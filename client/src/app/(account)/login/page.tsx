import { AuthPage } from "../auth-page";

export const metadata = { title: "Log in | Cliploom" };

export default function Login() {
  return <AuthPage signup={false} />;
}
