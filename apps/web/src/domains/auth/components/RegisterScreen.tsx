import { AuthSplitScreen } from '@/domains/auth/components/AuthSplitScreen';
import { RegisterForm } from '@/domains/auth/components/RegisterForm';

export function RegisterScreen() {
  return (
    <AuthSplitScreen>
      <RegisterForm />
    </AuthSplitScreen>
  );
}
