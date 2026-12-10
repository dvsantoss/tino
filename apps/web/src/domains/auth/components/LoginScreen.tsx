import { AuthSplitScreen } from '@/domains/auth/components/AuthSplitScreen';
import { LoginForm } from '@/domains/auth/components/LoginForm';

export function LoginScreen() {
  return (
    <AuthSplitScreen>
      <LoginForm />
    </AuthSplitScreen>
  );
}
