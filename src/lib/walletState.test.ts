import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BILL_SERVICES,
  COMPANY_API_CATEGORIES,
  OWNER_EMAIL,
  OWNER_INITIAL_PASSWORD,
  OnboardingPayload,
  SERVICE_OUT_OF_SERVICE_LABEL,
  TELECOM_NETWORKS,
  addAdminRole,
  addCompanyApiIntegration,
  approveAccountRecoveryByAdmin,
  approveRegistrationRequest,
  blockAccountLocal,
  buildSyriaCashWalletQr,
  changePasswordLocal,
  createInitialState,
  createSignedStateEnvelope,
  filterTransactions,
  formatMoney,
  getActiveTelecomNetworks,
  getAdminCredentialRecords,
  getCurrentTransactions,
  getCurrentUser,
  getDirectMessagesForThread,
  getManagementRecoveryRequests,
  getManagementSupportTickets,
  getPendingRegistrationRequests,
  getUnreadDirectMessagesCount,
  getUnreadNoticeCount,
  getUserSupportTickets,
  getVisibleAccountsForModeration,
  isReservedImpersonationName,
  loginAccount,
  loginWithEmailAndPassword,
  logoutAccount,
  markAllNoticesRead,
  markDirectMessagesRead,
  markSupportTicketReviewedLocal,
  mergeCloudRegistrationRequests,
  mergeCloudWalletAccounts,
  mergeCloudWalletTransactions,
  mergeCrossTabWalletState,
  parseSyriaCashWalletQr,
  payBillLocal,
  publishAnnouncementLocal,
  rejectAccountRecoveryByAdmin,
  rejectRegistrationRequest,
  removeAdminRole,
  removeCompanyApiIntegration,
  resetPasswordWithSecurityCode,
  saveUserIdentityProfile,
  sendDirectAdminMessage,
  sendDirectUserReply,
  setAccountVerifiedLocal,
  setServiceAvailabilityLocal,
  submitAccountRecoveryRequest,
  submitGuestSupportTicket,
  submitRegistrationRequest,
  submitSupportTicketLocal,
  toggleCompanyApiIntegration,
  topUpPhoneLocal,
  transferFunds,
  unblockAccountLocal,
  updateRecoverySecurityCode,
  validateOnboardingStep1,
  validateOnboardingStep2,
  validateRealIdName,
  validateRecoveryCodeFormat,
  validateRegistrationFields,
  validateScannedWalletQr,
  verifyPersistedEnvelope,
  verifyRecoverySecurityCode,
} from './walletState';

const ID_FRONT_IMG = 'data:image/jpeg;base64,ID_FRONT_SAMPLE_IMAGE';
const ID_BACK_IMG = 'data:image/jpeg;base64,ID_BACK_SAMPLE_IMAGE';
const CIVIL_FRONT_IMG = 'data:image/jpeg;base64,CIVIL_FRONT_SAMPLE_IMAGE';
const CIVIL_BACK_IMG = 'data:image/jpeg;base64,CIVIL_BACK_SAMPLE_IMAGE';

function makeOnboarding(overrides: Partial<OnboardingPayload> = {}): OnboardingPayload {
  const docType = overrides.documentType ?? 'id_card';
  return {
    firstName: 'أحمد',
    fatherName: 'محمود',
    surname: 'الخالد',
    motherName: 'سلمى',
    birthDate: '1994-03-15',
    gender: 'ذكر',
    city: 'دمشق',
    nationalNumber: '01020304051',
    documentType: docType,
    idFrontImage: docType === 'id_card' ? ID_FRONT_IMG : undefined,
    idBackImage: docType === 'id_card' ? ID_BACK_IMG : undefined,
    civilExtractFrontImage: docType === 'civil_extract' ? CIVIL_FRONT_IMG : undefined,
    civilExtractBackImage: docType === 'civil_extract' ? CIVIL_BACK_IMG : undefined,
    recoverySecurityCode: '654321',
    ...overrides,
  };
}

function submitAndApproveAccount(
  state: ReturnType<typeof createInitialState>,
  params: { email: string; password: string; onboarding: OnboardingPayload }
) {
  const sub = submitRegistrationRequest(state, params);
  assert.equal(sub.ok, true, sub.message);
  const reqId = sub.state.registrationRequests[0].id;
  const ownerState = loginWithEmailAndPassword(sub.state, {
    email: OWNER_EMAIL,
    password: OWNER_INITIAL_PASSWORD,
  }).state;
  const approved = approveRegistrationRequest(ownerState, reqId);
  assert.equal(approved.ok, true, approved.message);
  return logoutAccount(approved.state);
}

test('manual registration approval: new accounts are NEVER activated automatically and require explicit Admin/Owner approval', () => {
  assert.equal(validateRealIdName('أبو كذا').ok, false);
  assert.equal(validateRealIdName('أحمد محمد الخالد').ok, true);
  assert.equal(isReservedImpersonationName('مالك سوريا كاش'), true);
  assert.equal(validateRecoveryCodeFormat('654321'), '654321');
  assert.equal(validateRecoveryCodeFormat('٦٥٤٣٢١'), '654321');
  assert.equal(validateRecoveryCodeFormat('12345'), null);

  let state = createInitialState();

  // Registration Step 0 requires valid email, password, and 6-digit recovery security code
  assert.equal(
    validateRegistrationFields(state, {
      email: 'samer@syriacash.app',
      password: 'Password123',
      confirmPassword: 'Password123',
      recoverySecurityCode: '123',
    }).ok,
    false
  );

  // Step 1 rejects aliases and notifies admins
  const aliasStep1 = validateOnboardingStep1(state, {
    email: 'samer@syriacash.app',
    firstName: 'أبو',
    fatherName: 'خالد',
    surname: 'العلي',
    motherName: 'منى',
    birthDate: '1992-07-10',
    gender: 'ذكر',
  });
  assert.equal(aliasStep1.ok, false);
  state = aliasStep1.state;
  assert.equal(state.securityAlerts[0].type, 'اسم مستعار');

  // Step 2 rejects missing back photo or identical front/back photo
  assert.equal(
    validateOnboardingStep2(state, {
      email: 'samer@syriacash.app',
      city: 'حلب',
      nationalNumber: '02030405061',
      documentType: 'id_card',
      idFrontImage: ID_FRONT_IMG,
      idBackImage: '',
    }).ok,
    false
  );
  const dupSides = validateOnboardingStep2(state, {
    email: 'samer@syriacash.app',
    city: 'حلب',
    nationalNumber: '02030405061',
    documentType: 'civil_extract',
    civilExtractFrontImage: CIVIL_FRONT_IMG,
    civilExtractBackImage: CIVIL_FRONT_IMG,
  });
  assert.equal(dupSides.ok, false);
  state = dupSides.state;
  assert.equal(state.securityAlerts[0].type, 'محاولة تزوير');

  // Submitting registration with BOTH ID Card & Civil Extract queues request for management ONLY
  const submitted = submitRegistrationRequest(state, {
    email: 'samer@syriacash.app',
    password: 'Password123',
    onboarding: makeOnboarding({
      firstName: 'سامر',
      fatherName: 'خالد',
      surname: 'المنصور',
      motherName: 'هدى',
      birthDate: '1992-07-10',
      gender: 'ذكر',
      city: 'حلب',
      nationalNumber: '02030405061',
      documentType: 'id_card',
      idFrontImage: ID_FRONT_IMG,
      idBackImage: ID_BACK_IMG,
      civilExtractFrontImage: CIVIL_FRONT_IMG,
      civilExtractBackImage: CIVIL_BACK_IMG,
      recoverySecurityCode: '482910',
    }),
  });
  assert.equal(submitted.ok, true);
  assert.ok(submitted.message?.includes('قيد المراجعة'));
  state = submitted.state;

  // Account MUST NOT exist in active accounts or be logged in before management approval
  assert.equal(state.accounts['samer@syriacash.app'], undefined);
  assert.equal(state.currentEmail, null);
  assert.equal(getPendingRegistrationRequests(state).length, 1);

  // Stored pending request hashes password & recovery code (never plaintext)
  const req = state.registrationRequests[0];
  assert.equal(req.passwordHash.includes('Password123'), false);
  assert.equal(req.recoveryCodeHash.includes('482910'), false);
  assert.equal(req.profile.idFrontImage, ID_FRONT_IMG);
  assert.equal(req.profile.civilExtractFrontImage, CIVIL_FRONT_IMG);

  // Owner received notification of pending request
  assert.ok(
    state.notices.some(
      (n) => n.email === OWNER_EMAIL && n.title.includes('طلب إنشاء حساب جديد')
    )
  );

  // Pending user trying to sign in gets clear under-review message
  const prematureLogin = loginWithEmailAndPassword(state, {
    email: 'samer@syriacash.app',
    password: 'Password123',
  });
  assert.equal(prematureLogin.ok, false);
  assert.ok(prematureLogin.message?.includes('قيد المراجعة'));

  // Duplicate national number against pending request is blocked
  const dupPendingNat = validateOnboardingStep2(state, {
    email: 'other@syriacash.app',
    city: 'حمص',
    nationalNumber: '02030405061',
    documentType: 'id_card',
    idFrontImage: ID_FRONT_IMG,
    idBackImage: ID_BACK_IMG,
  });
  assert.equal(dupPendingNat.ok, false);

  // Unauthenticated user cannot approve registration requests
  assert.equal(approveRegistrationRequest(state, req.id).ok, false);

  // Owner reviews & explicitly approves request -> activates account
  state = loginAccount(state, OWNER_EMAIL, OWNER_INITIAL_PASSWORD).state;
  const approved = approveRegistrationRequest(state, req.id);
  assert.equal(approved.ok, true);
  state = approved.state;

  const samer = state.accounts['samer@syriacash.app'];
  assert.ok(samer);
  assert.equal(samer.displayName, 'سامر خالد المنصور');
  assert.equal(samer.verified, true);
  assert.equal(samer.role, 'user');
  assert.equal('phone' in samer, false);
  assert.equal(getPendingRegistrationRequests(state).length, 0);
  assert.equal(state.registrationRequests[0].status, 'مقبول');

  // Newly approved user logs in via Email + Password ONLY
  const samerLogin = loginWithEmailAndPassword(logoutAccount(state), {
    email: 'samer@syriacash.app',
    password: 'Password123',
  });
  assert.equal(samerLogin.ok, true);

  // Rejection flow prevents activation and explains rejection on login
  const rejectedSub = submitRegistrationRequest(logoutAccount(state), {
    email: 'rejected@syriacash.app',
    password: 'Password123',
    onboarding: makeOnboarding({
      firstName: 'رامي',
      fatherName: 'سمير',
      surname: 'الحسن',
      motherName: 'ريم',
      nationalNumber: '09080706051',
    }),
  });
  assert.equal(rejectedSub.ok, true);
  state = loginAccount(rejectedSub.state, OWNER_EMAIL, OWNER_INITIAL_PASSWORD).state;
  const rejRes = rejectRegistrationRequest(
    state,
    state.registrationRequests[0].id,
    'صورة الهوية غير مطابقة للبيانات'
  );
  assert.equal(rejRes.ok, true);
  state = logoutAccount(rejRes.state);
  assert.equal(state.accounts['rejected@syriacash.app'], undefined);
  const rejLogin = loginWithEmailAndPassword(state, {
    email: 'rejected@syriacash.app',
    password: 'Password123',
  });
  assert.equal(rejLogin.ok, false);
  assert.ok(rejLogin.message?.includes('صورة الهوية غير مطابقة'));
});

test('phone balance and bill payment default to out-of-service and require admin activation + valid MTN/Syriatel API', () => {
  let state = createInitialState();
  assert.equal(SERVICE_OUT_OF_SERVICE_LABEL, 'خارج عن الخدمة مؤقتاً');
  assert.deepEqual(TELECOM_NETWORKS, ['سيريتل', 'MTN']);
  assert.equal(COMPANY_API_CATEGORIES.includes('MTN'), true);
  assert.equal(COMPANY_API_CATEGORIES.includes('سيريتل'), true);
  assert.deepEqual(BILL_SERVICES, ['الكهرباء', 'المياه', 'الإنترنت']);

  // Both services MUST default to disabled (خارج عن الخدمة مؤقتاً)
  assert.equal(state.serviceAvailability.phoneBalanceEnabled, false);
  assert.equal(state.serviceAvailability.billPaymentEnabled, false);

  state = loginAccount(state, OWNER_EMAIL, OWNER_INITIAL_PASSWORD).state;

  // Using either service while disabled fails with out-of-service notice
  const billBlocked = payBillLocal(state, {
    service: 'الكهرباء',
    reference: 'EL-100',
    amount: 50000,
  });
  assert.equal(billBlocked.ok, false);
  assert.ok(billBlocked.message?.includes(SERVICE_OUT_OF_SERVICE_LABEL));

  const topupBlocked = topUpPhoneLocal(state, {
    phone: '0933123456',
    network: 'سيريتل',
    amount: 25000,
  });
  assert.equal(topupBlocked.ok, false);
  assert.ok(topupBlocked.message?.includes(SERVICE_OUT_OF_SERVICE_LABEL));

  // Attempting to activate Phone Balance WITHOUT valid MTN/Syriatel API MUST FAIL
  const enableNoApi = setServiceAvailabilityLocal(state, 'phoneBalance', true);
  assert.equal(enableNoApi.ok, false);
  assert.equal(enableNoApi.state.serviceAvailability.phoneBalanceEnabled, false);

  // Invalid API URLs (http, localhost) or short API keys are rejected
  assert.equal(
    addCompanyApiIntegration(state, {
      companyName: 'سيريتل',
      category: 'سيريتل',
      endpointUrl: 'http://localhost:8080/api',
      apiKey: 'syriatel-key-9999',
    }).ok,
    false
  );
  assert.equal(
    addCompanyApiIntegration(state, {
      companyName: 'MTN',
      category: 'MTN',
      endpointUrl: 'https://api.mtn.sy/v1',
      apiKey: '123',
    }).ok,
    false
  );

  // Adding a valid Syriatel API unlocks enabling Phone Balance for Syriatel ONLY
  const syriatelApi = addCompanyApiIntegration(state, {
    companyName: 'سيريتل',
    category: 'سيريتل',
    endpointUrl: 'https://api.syriatel.sy/v1',
    apiKey: 'syr-prod-secret-8842',
  });
  assert.equal(syriatelApi.ok, true);
  state = syriatelApi.state;
  assert.deepEqual(getActiveTelecomNetworks(state), ['سيريتل']);

  const enablePhone = setServiceAvailabilityLocal(state, 'phoneBalance', true);
  assert.equal(enablePhone.ok, true);
  state = enablePhone.state;
  assert.equal(state.serviceAvailability.phoneBalanceEnabled, true);

  // MTN top-up still blocked until MTN API is also added!
  const mtnBeforeApi = topUpPhoneLocal(state, {
    phone: '0944123456',
    network: 'MTN',
    amount: 15000,
  });
  assert.equal(mtnBeforeApi.ok, false);

  // Syriatel top-up succeeds cleanly
  const syriatelTopup = topUpPhoneLocal(state, {
    phone: '0933123456',
    network: 'سيريتل',
    amount: 25000,
  });
  assert.equal(syriatelTopup.ok, true);
  state = syriatelTopup.state;
  assert.equal(state.accounts[OWNER_EMAIL].balance, 16975000);

  // Add MTN API -> MTN top-up succeeds
  const mtnApi = addCompanyApiIntegration(state, {
    companyName: 'MTN',
    category: 'MTN',
    endpointUrl: 'https://api.mtn.sy/v1',
    apiKey: 'mtn-prod-secret-7731',
  });
  assert.equal(mtnApi.ok, true);
  state = mtnApi.state;
  assert.deepEqual(getActiveTelecomNetworks(state), ['سيريتل', 'MTN']);
  const mtnTopup = topUpPhoneLocal(state, {
    phone: '0944123456',
    network: 'MTN',
    amount: 15000,
  });
  assert.equal(mtnTopup.ok, true);
  state = mtnTopup.state;

  // Disabling or removing all MTN & Syriatel APIs automatically disables Phone Balance!
  state = toggleCompanyApiIntegration(state, state.companyApis[0].id).state; // pause MTN
  assert.equal(state.serviceAvailability.phoneBalanceEnabled, true); // Syriatel still active
  state = removeCompanyApiIntegration(state, state.companyApis[1].id).state; // remove Syriatel
  assert.equal(getActiveTelecomNetworks(state).length, 0);
  assert.equal(state.serviceAvailability.phoneBalanceEnabled, false);

  // Enabling Bill Payment unlocks bill payments
  const enableBills = setServiceAvailabilityLocal(state, 'billPayment', true);
  assert.equal(enableBills.ok, true);
  state = enableBills.state;
  const billPaid = payBillLocal(state, {
    service: 'الكهرباء',
    reference: 'EL-100',
    amount: 50000,
  });
  assert.equal(billPaid.ok, true);
});

test('owner stays completely invisible, recovery security code works, and pre-login support & admin API management work', () => {
  let state = createInitialState();
  assert.equal(formatMoney(17000000), '17,000,000');

  // Create & approve Ahmad and Fadi
  state = submitAndApproveAccount(state, {
    email: 'ahmad@syriacash.app',
    password: 'Password123',
    onboarding: makeOnboarding({ recoverySecurityCode: '778899' }),
  });
  state = submitAndApproveAccount(state, {
    email: 'fadi@syriacash.app',
    password: 'Password123',
    onboarding: makeOnboarding({
      firstName: 'فادي',
      fatherName: 'سمير',
      surname: 'قاسم',
      motherName: 'نادية',
      nationalNumber: '04050607082',
      recoverySecurityCode: '112233',
    }),
  });

  const ahmad = state.accounts['ahmad@syriacash.app'];

  // Non-owner cannot see Owner in moderation list or scan Owner QR
  assert.equal(
    getVisibleAccountsForModeration(state).some((a) => a.email === OWNER_EMAIL),
    false
  );
  assert.equal(
    validateScannedWalletQr(state, buildSyriaCashWalletQr('SC-OWNER-0001')).ok,
    false
  );

  // Owner appoints Fadi as Admin & funds Ahmad
  state = loginAccount(state, OWNER_EMAIL, OWNER_INITIAL_PASSWORD).state;
  state = addAdminRole(state, 'fadi@syriacash.app').state;
  state = transferFunds(state, ahmad.walletNumber, 50000).state;
  state = logoutAccount(state);

  // Unauthenticated visitor sends pre-login support ticket -> notifies Owner & Admin Fadi
  const guestRes = submitGuestSupportTicket(state, {
    senderName: 'زائر كريم',
    senderEmail: 'visitor@example.com',
    subject: 'مساعدة قبل تسجيل الدخول',
    message: 'أحتاج توضيحاً حول تفعيل الحساب.',
    attachmentDataUrl: ID_FRONT_IMG,
    attachmentName: 'question.jpg',
  });
  assert.equal(guestRes.ok, true);
  state = guestRes.state;
  assert.ok(
    state.notices.some(
      (n) => n.email === OWNER_EMAIL && n.title.includes('مساعدة قبل تسجيل الدخول')
    )
  );
  assert.ok(
    state.notices.some(
      (n) => n.email === 'fadi@syriacash.app' && n.title.includes('مساعدة قبل تسجيل الدخول')
    )
  );

  // Admin Fadi can add MTN API, toggle services, review support, and moderate — but CANNOT appoint Admins
  state = loginAccount(state, 'fadi@syriacash.app', 'Password123').state;
  assert.equal(addAdminRole(state, 'ahmad@syriacash.app').ok, false);
  const adminMtn = addCompanyApiIntegration(state, {
    companyName: 'MTN',
    category: 'MTN',
    endpointUrl: 'https://api.mtn.sy/v2',
    apiKey: 'mtn-admin-key-5511',
  });
  assert.equal(adminMtn.ok, true);
  state = adminMtn.state;
  const reviewed = markSupportTicketReviewedLocal(state, state.supportTickets[0].id);
  assert.equal(reviewed.ok, true);
  state = reviewed.state;

  // Automatic security-code verification & auto password reset MUST BE STRICTLY DISABLED
  state = logoutAccount(state);
  assert.equal(
    verifyRecoverySecurityCode(state, { email: OWNER_EMAIL, securityCode: '778899' }).valid,
    false
  );
  assert.equal(
    verifyRecoverySecurityCode(state, { email: 'ahmad@syriacash.app', securityCode: '778899' })
      .valid,
    false
  );
  assert.equal(
    resetPasswordWithSecurityCode(state, {
      email: 'ahmad@syriacash.app',
      securityCode: '778899',
      newPassword: 'Recovered99',
    }).ok,
    false
  );

  // Manual account recovery request -> Admin-only execution + strict code match check
  // Owner email is silently protected (anti-enumeration: never queues a recovery request)
  const ownerRecAttempt = submitAccountRecoveryRequest(state, {
    email: OWNER_EMAIL,
    securityCode: '778899',
    requestedNewPassword: 'HackOwner99',
  });
  assert.equal(ownerRecAttempt.state.recoveryRequests.length, 0);

  const wrongCodeReq = submitAccountRecoveryRequest(state, {
    email: 'ahmad@syriacash.app',
    securityCode: '000000',
    requestedNewPassword: 'WrongReset99',
  });
  assert.equal(wrongCodeReq.ok, true);
  state = wrongCodeReq.state;
  const wrongReqId = state.recoveryRequests[0].id;
  assert.equal(state.recoveryRequests[0].codeVerifiedByMatch, false);

  const rightCodeReq = submitAccountRecoveryRequest(state, {
    email: 'ahmad@syriacash.app',
    securityCode: '778899',
    requestedNewPassword: 'Recovered99',
  });
  assert.equal(rightCodeReq.ok, true);
  state = rightCodeReq.state;
  const rightReqId = state.recoveryRequests[0].id;
  assert.equal(state.recoveryRequests[0].codeVerifiedByMatch, true);

  // Regular user cannot view credential vault, recovery requests, or approve recovery
  const ahmadPreReset = loginAccount(state, 'ahmad@syriacash.app', 'Password123').state;
  assert.equal(getAdminCredentialRecords(ahmadPreReset).length, 0);
  assert.equal(getManagementRecoveryRequests(ahmadPreReset).length, 0);
  assert.equal(approveAccountRecoveryByAdmin(ahmadPreReset, { requestId: rightReqId }).ok, false);

  // Admin Fadi reviews requests: mismatched code MUST be blocked from recovery!
  state = loginAccount(state, 'fadi@syriacash.app', 'Password123').state;
  const credRecords = getAdminCredentialRecords(state);
  assert.equal(credRecords.some((r) => r.email === OWNER_EMAIL), false);
  assert.equal(credRecords.some((r) => r.email === 'ahmad@syriacash.app'), true);
  assert.equal(approveAccountRecoveryByAdmin(state, { requestId: wrongReqId }).ok, false);
  const rejWrong = rejectAccountRecoveryByAdmin(state, {
    requestId: wrongReqId,
    reason: 'رمز الأمان غير مطابق',
  });
  assert.equal(rejWrong.ok, true);
  state = rejWrong.state;

  // Matching security code succeeds when executed by Admin
  const approvedRecovery = approveAccountRecoveryByAdmin(state, { requestId: rightReqId });
  assert.equal(approvedRecovery.ok, true);
  state = logoutAccount(approvedRecovery.state);

  // Ahmad signs in with new password, cannot transfer to Owner, updates recovery code & identity docs
  state = loginAccount(state, 'ahmad@syriacash.app', 'Recovered99').state;
  assert.equal(transferFunds(state, 'SC-OWNER-0001', 1000).ok, false);
  const ahmadTx = getCurrentTransactions(state);
  assert.equal(ahmadTx[0].details.includes('SC-OWNER-0001'), false);
  assert.equal(filterTransactions(ahmadTx, 'incoming').length, 1);

  assert.equal(
    updateRecoverySecurityCode(state, {
      currentPassword: 'Recovered99',
      newSecurityCode: '246810',
    }).ok,
    true
  );
  assert.equal(changePasswordLocal(state, 'Recovered99', 'FinalPass99').ok, true);

  const idSave = saveUserIdentityProfile(state, {
    firstName: 'أحمد',
    fatherName: 'محمود',
    surname: 'الخالد',
    motherName: 'سلمى',
    nationalNumber: '01020304051',
    city: 'دمشق',
    idFrontImage: ID_FRONT_IMG,
    idBackImage: ID_BACK_IMG,
  });
  assert.equal(idSave.ok, true);
  state = idSave.state;

  // Support messages MUST NEVER appear to regular users, ONLY to Admins & Owner
  const supRes = submitSupportTicketLocal(state, {
    subject: 'استفسار سري',
    message: 'تفاصيل الاستفسار السري.',
  });
  assert.equal(supRes.ok, true);
  state = supRes.state;
  assert.equal(getUserSupportTickets(state).length, 0);
  assert.equal(getManagementSupportTickets(state).length, 0);

  // Owner moderation checks (support inbox visible to Owner, verify toggle, block/unblock, announcement, QR, notices)
  state = loginAccount(logoutAccount(state), OWNER_EMAIL, OWNER_INITIAL_PASSWORD).state;
  assert.ok(
    getManagementSupportTickets(state).some((t) => t.subject === 'استفسار سري')
  );
  assert.equal(
    parseSyriaCashWalletQr(buildSyriaCashWalletQr(ahmad.walletNumber)),
    ahmad.walletNumber
  );
  state = publishAnnouncementLocal(state, 'إعلان رسمي').state;
  assert.equal(state.announcement, 'إعلان رسمي');
  state = setAccountVerifiedLocal(state, 'ahmad@syriacash.app', false).state;
  assert.equal(state.accounts['ahmad@syriacash.app'].verified, false);
  state = blockAccountLocal(state, 'ahmad@syriacash.app').state;
  assert.equal(state.accounts['ahmad@syriacash.app'].blocked, true);
  state = unblockAccountLocal(state, 'ahmad@syriacash.app').state;
  assert.equal(removeAdminRole(state, 'fadi@syriacash.app').ok, true);

  state = loginAccount(logoutAccount(state), 'ahmad@syriacash.app', 'Recovered99').state;
  assert.ok(getUnreadNoticeCount(state) >= 1);
  state = markAllNoticesRead(state);
  assert.equal(getUnreadNoticeCount(state), 0);
});

test('direct two-way chat between Management and users & SHA-256 persistence tamper detection', () => {
  let state = createInitialState();
  state = submitAndApproveAccount(state, {
    email: 'lina@syriacash.app',
    password: 'Password123',
    onboarding: makeOnboarding({
      firstName: 'لينا',
      fatherName: 'وليد',
      surname: 'سالم',
      motherName: 'منى',
      gender: 'أنثى',
      nationalNumber: '07080910112',
      recoverySecurityCode: '314159',
    }),
  });

  // Regular user cannot send an admin message
  state = loginAccount(state, 'lina@syriacash.app', 'Password123').state;
  assert.equal(
    sendDirectAdminMessage(state, {
      targetEmail: 'lina@syriacash.app',
      text: 'اختبار غير مصرح',
    }).ok,
    false
  );

  // Owner sends a document request to Lina — sender identity is anonymized as Management Team
  state = loginAccount(logoutAccount(state), OWNER_EMAIL, OWNER_INITIAL_PASSWORD).state;
  assert.equal(
    sendDirectAdminMessage(state, {
      targetEmail: OWNER_EMAIL,
      text: 'لا يجوز مخاطبة المالك',
    }).ok,
    false
  );
  const reqDoc = sendDirectAdminMessage(state, {
    targetEmail: 'lina@syriacash.app',
    text: 'يرجى تزويدنا بصورة إخراج قيد واضحة لتحديث ملفك.',
    isDocumentRequest: true,
  });
  assert.equal(reqDoc.ok, true);
  state = reqDoc.state;
  const adminMsg = getDirectMessagesForThread(state, 'lina@syriacash.app')[0];
  assert.equal(adminMsg.senderName, 'فريق الإدارة — سوريا كاش');
  assert.equal(adminMsg.senderName.includes(OWNER_EMAIL), false);
  assert.equal(adminMsg.isDocumentRequest, true);

  // Lina sees unread count = 1, marks read, and replies with text + document attachment
  state = loginAccount(logoutAccount(state), 'lina@syriacash.app', 'Password123').state;
  assert.equal(getUnreadDirectMessagesCount(state), 1);
  state = markDirectMessagesRead(state, 'lina@syriacash.app');
  assert.equal(getUnreadDirectMessagesCount(state), 0);

  const replyRes = sendDirectUserReply(state, {
    text: 'تفضلوا صورة إخراج القيد المطلوبة.',
    attachmentDataUrl: CIVIL_FRONT_IMG,
    attachmentName: 'civil-extract.jpg',
  });
  assert.equal(replyRes.ok, true);
  state = replyRes.state;

  // Management receives Lina's reply and attachment
  state = loginAccount(logoutAccount(state), OWNER_EMAIL, OWNER_INITIAL_PASSWORD).state;
  const thread = getDirectMessagesForThread(state, 'lina@syriacash.app');
  assert.equal(thread.length, 2);
  assert.equal(thread[1].senderRole, 'user');
  assert.equal(thread[1].attachmentDataUrl, CIVIL_FRONT_IMG);

  // SHA-256 signed persistence envelope verifies clean data and flags tampered balance/role
  const envelope = createSignedStateEnvelope(state);
  const cleanCheck = verifyPersistedEnvelope(envelope);
  assert.equal(cleanCheck.ok, true);

  const parsed = JSON.parse(envelope);
  parsed.state.accounts['lina@syriacash.app'].balance = 999999999;
  const tamperedCheck = verifyPersistedEnvelope(JSON.stringify(parsed));
  assert.equal(tamperedCheck.ok, false);
  if (!tamperedCheck.ok) {
    assert.equal(tamperedCheck.tampered, true);
  }
});

test('cloud and cross-tab registration sync brings first-time users to Owner panel and activates approved accounts', () => {
  // User registers on Device A
  const userDeviceInitial = createInitialState();
  const userSub = submitRegistrationRequest(userDeviceInitial, {
    email: 'noor@syriacash.app',
    password: 'NoorPassword99',
    onboarding: makeOnboarding({
      firstName: 'نور',
      fatherName: 'طارق',
      surname: 'الزين',
      motherName: 'هند',
      nationalNumber: '03040506071',
      recoverySecurityCode: '135790',
    }),
  });
  assert.equal(userSub.ok, true);
  const req = userSub.state.registrationRequests[0];

  // Owner on Device B starts with empty registrationRequests and receives cloud record
  let ownerState = loginAccount(createInitialState(), OWNER_EMAIL, OWNER_INITIAL_PASSWORD).state;
  ownerState = mergeCloudRegistrationRequests(ownerState, [
    {
      id: req.id,
      email: req.email,
      displayName: req.displayName,
      nationalNumber: req.profile.nationalNumber ?? '',
      city: req.profile.city ?? 'دمشق',
      birthDate: req.profile.birthDate ?? '1994-03-15',
      gender: 'ذكر',
      documentType: 'id_card',
      hasIdDocuments: true,
      hasCivilDocuments: false,
      salt: req.salt,
      passwordHash: req.passwordHash,
      recoveryCodeSalt: req.recoveryCodeSalt,
      recoveryCodeHash: req.recoveryCodeHash,
      status: 'قيد المراجعة',
      createdAt: req.createdAt,
    },
  ]);

  assert.equal(getPendingRegistrationRequests(ownerState).length, 1);
  assert.equal(ownerState.registrationRequests[0].email, 'noor@syriacash.app');

  // Owner approves on Device B -> wallet number generated and account automatically verified
  const approvedOnOwner = approveRegistrationRequest(ownerState, req.id);
  assert.equal(approvedOnOwner.ok, true);
  const approvedAccount = approvedOnOwner.state.accounts['noor@syriacash.app'];
  const assignedWallet = approvedAccount.walletNumber;
  assert.ok(assignedWallet.startsWith('SC-'));
  assert.equal(approvedAccount.verified, true);
  assert.equal(approvedAccount.identityStatus, 'حساب موثّق');

  // Device A receives approved status via cloud -> account unlocks, auto-verifies, and can log in!
  const userSynced = mergeCloudRegistrationRequests(userSub.state, [
    {
      id: req.id,
      email: req.email,
      displayName: req.displayName,
      nationalNumber: req.profile.nationalNumber ?? '',
      city: req.profile.city ?? 'دمشق',
      birthDate: req.profile.birthDate ?? '1994-03-15',
      gender: 'ذكر',
      documentType: 'id_card',
      hasIdDocuments: true,
      hasCivilDocuments: false,
      salt: req.salt,
      passwordHash: req.passwordHash,
      recoveryCodeSalt: req.recoveryCodeSalt,
      recoveryCodeHash: req.recoveryCodeHash,
      status: 'مقبول',
      reviewedBy: 'مالك سوريا كاش',
      walletNumber: assignedWallet,
      createdAt: req.createdAt,
    },
  ]);
  const userLogin = loginWithEmailAndPassword(userSynced, {
    email: 'noor@syriacash.app',
    password: 'NoorPassword99',
  });
  assert.equal(userLogin.ok, true);
  assert.equal(getCurrentUser(userLogin.state)?.walletNumber, assignedWallet);
  assert.equal(getCurrentUser(userLogin.state)?.verified, true);
  assert.equal(getCurrentUser(userLogin.state)?.identityStatus, 'حساب موثّق');

  // Cross-tab merge preserves active Owner session while absorbing new registration requests
  const crossMerged = mergeCrossTabWalletState(ownerState, userSub.state);
  assert.equal(crossMerged.currentEmail, OWNER_EMAIL);
  assert.equal(crossMerged.registrationRequests[0].email, 'noor@syriacash.app');
});

test('email-bound cloud wallet hydration restores exact balances after data wipe and blocks duplicate-email re-registration', () => {
  // 1. Build an approved user with funds and a transaction
  let original = createInitialState();
  original = submitAndApproveAccount(original, {
    email: 'tariq@syriacash.app',
    password: 'TariqPassword99',
    onboarding: makeOnboarding({
      firstName: 'طارق',
      fatherName: 'حسام',
      surname: 'العبدالله',
      motherName: 'سعاد',
      nationalNumber: '08091011123',
      recoverySecurityCode: '998877',
    }),
  });
  const tariqOrig = original.accounts['tariq@syriacash.app'];
  original = loginAccount(original, OWNER_EMAIL, OWNER_INITIAL_PASSWORD).state;
  original = transferFunds(original, tariqOrig.walletNumber, 250000).state;
  const fundedTariq = original.accounts['tariq@syriacash.app'];
  const creditTx = original.transactions.find(
    (t) => t.walletNumber === fundedTariq.walletNumber && t.incoming
  );
  assert.ok(creditTx);
  assert.equal(fundedTariq.balance, 250000);

  // 2. Simulate complete browser wipe / app reinstall
  let wiped = createInitialState();
  assert.equal(wiped.accounts['tariq@syriacash.app'], undefined);
  assert.equal(wiped.accounts[OWNER_EMAIL].balance, 17000000);

  // 3. Hydrate cloud accounts & transactions from Firestore
  wiped = mergeCloudWalletAccounts(wiped, [
    {
      accountKey: 'acc_tariq',
      ownerUid: 'uid_tariq',
      email: fundedTariq.email,
      displayName: fundedTariq.displayName,
      walletNumber: fundedTariq.walletNumber,
      role: 'user',
      verified: true,
      blocked: false,
      balance: fundedTariq.balance,
      salt: fundedTariq.salt,
      passwordHash: fundedTariq.passwordHash,
      recoveryCodeSalt: fundedTariq.recoveryCodeSalt,
      recoveryCodeHash: fundedTariq.recoveryCodeHash,
      nationalNumber: fundedTariq.profile.nationalNumber,
      city: fundedTariq.profile.city,
      birthDate: fundedTariq.profile.birthDate,
      gender: 'ذكر',
      createdAt: fundedTariq.createdAt,
      updatedAt: new Date(Date.now() + 5000).toISOString(),
    },
    {
      accountKey: 'acc_owner',
      ownerUid: 'uid_owner',
      email: OWNER_EMAIL,
      displayName: original.accounts[OWNER_EMAIL].displayName,
      walletNumber: original.accounts[OWNER_EMAIL].walletNumber,
      role: 'owner',
      verified: true,
      blocked: false,
      balance: 16750000,
      salt: original.accounts[OWNER_EMAIL].salt,
      passwordHash: original.accounts[OWNER_EMAIL].passwordHash,
      createdAt: original.accounts[OWNER_EMAIL].createdAt,
      updatedAt: new Date(Date.now() + 5000).toISOString(),
    },
  ]);

  wiped = mergeCloudWalletTransactions(wiped, [
    {
      id: creditTx.id,
      walletNumber: creditTx.walletNumber,
      title: creditTx.title,
      details: creditTx.details,
      amount: creditTx.amount,
      incoming: creditTx.incoming,
      status: creditTx.status,
      createdAt: creditTx.createdAt,
    },
  ]);

  // Merging the same transactions again does not duplicate
  wiped = mergeCloudWalletTransactions(wiped, [
    {
      id: creditTx.id,
      walletNumber: creditTx.walletNumber,
      title: creditTx.title,
      details: creditTx.details,
      amount: creditTx.amount,
      incoming: creditTx.incoming,
      status: creditTx.status,
      createdAt: creditTx.createdAt,
    },
  ]);

  // Owner & user exact balances are restored after wipe
  assert.equal(wiped.accounts[OWNER_EMAIL].balance, 16750000);
  const restoredLogin = loginWithEmailAndPassword(wiped, {
    email: 'tariq@syriacash.app',
    password: 'TariqPassword99',
  });
  assert.equal(restoredLogin.ok, true);
  assert.equal(getCurrentUser(restoredLogin.state)?.balance, 250000);
  assert.equal(getCurrentTransactions(restoredLogin.state).length, 1);

  // Attempting to register a new account using the already-existing email MUST FAIL
  const dupAttempt = validateRegistrationFields(logoutAccount(restoredLogin.state), {
    email: 'tariq@syriacash.app',
    password: 'NewPassword99',
    confirmPassword: 'NewPassword99',
    recoverySecurityCode: '111222',
  });
  assert.equal(dupAttempt.ok, false);
});
