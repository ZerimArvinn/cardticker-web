export const amplifyConfig = {
  Auth: {
    Cognito: {
      userPoolId: 'us-east-1_L2VDHCfsm',
      userPoolClientId: '18t3duef0f88leu6m9bmkmrf4',
      signUpVerificationMethod: 'code' as const,
      loginWith: {
        email: true,
      },
    }
  }
};

