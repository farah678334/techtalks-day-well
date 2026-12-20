import AuthPageShell from "../../components/auth/AuthPageShell";
import SignupForm from "./SignupForm";

export const metadata = {
  title: "Create your account | Daywell",
  description: "Start building a routine that works with your life.",
};

export default function SignupPage() {
  return (
    <AuthPageShell headingId="signup-heading">
      <SignupForm />
    </AuthPageShell>
  );
}
