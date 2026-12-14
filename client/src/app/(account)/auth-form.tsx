"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { createButtonClass } from "@/components/marketing/create-link";
import { Serif } from "@/components/marketing/section-heading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authConfigured, getAuthClient, googleAuthEnabled } from "@/lib/supabase-auth";
import { cn } from "@/lib/utils";

type Step = "credentials" | "verify" | "forgot" | "recovery" | "new-password";

const labels: Record<Step, string> = {
  credentials: "Continue with email",
  verify: "Verify email",
  forgot: "Send reset code",
  recovery: "Verify reset code",
  "new-password": "Save new password",
};

const textButton = "w-fit cursor-pointer text-sm font-medium underline underline-offset-4 disabled:opacity-50";
const stepHeadings = {
  verify: ["Verify your", "email"],
  forgot: ["Reset your", "password"],
  recovery: ["Check your", "email"],
  "new-password": ["Choose a new", "password"],
};

export function AuthForm({ signup }: { signup: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("credentials");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [recoveryUserId, setRecoveryUserId] = useState<string>();

  async function run(action: () => Promise<void>) {
    setPending(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Try again.");
    } finally {
      setPending(false);
    }
  }

  function changeStep(next: Step) {
    setStep(next);
    setError("");
    setNotice("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get("password") ?? "");
    const token = String(fields.get("code") ?? "").replace(/\D/g, "");
    const address = email.trim();

    void run(async () => {
      const auth = getAuthClient();
      if (step === "forgot") {
        const result = await auth.resetPasswordForEmail(address);
        if (result.error && result.error.code !== "user_not_found") throw result.error;
        setStep("recovery");
        return;
      }

      if (step === "verify" || step === "recovery") {
        const { data, error } = await auth.verifyOtp({
          email: address,
          token,
          type: step === "verify" ? "email" : "recovery",
        });
        if (error) throw error;
        if (!data.session) throw new Error("The code could not be verified. Request a new code.");
        if (step === "verify") {
          router.replace("/dashboard");
        } else {
          setRecoveryUserId(data.session.user.id);
          setStep("new-password");
        }
        return;
      }

      if (step === "new-password") {
        if (password !== fields.get("confirm-password")) throw new Error("The passwords don’t match.");
        const { data } = await auth.getSession();
        if (!data.session || data.session.user.id !== recoveryUserId) {
          setStep("forgot");
          throw new Error("Your recovery session ended. Request a new code.");
        }
        const { error } = await auth.updateUser({ password });
        if (error) throw error;
        router.replace("/dashboard");
        return;
      }

      if (signup) {
        const { data, error } = await auth.signUp({
          email: address,
          password,
          options: { data: { full_name: String(fields.get("name") ?? "").trim() } },
        });
        if (error) throw error;
        if (data.session) router.replace("/dashboard");
        else setStep("verify");
      } else {
        const { error } = await auth.signInWithPassword({ email: address, password });
        if (error?.code === "email_not_confirmed") {
          setStep("verify");
          setNotice("Verify your email with the code you received, or request a new code.");
        } else if (error) {
          throw error;
        } else {
          router.replace("/dashboard");
        }
      }
    });
  }

  function resend() {
    void run(async () => {
      const auth = getAuthClient();
      if (step === "verify") {
        const { error } = await auth.resend({ type: "signup", email: email.trim() });
        if (error) throw error;
        setNotice("Check your inbox for a new verification code.");
      } else {
        const { error } = await auth.resetPasswordForEmail(email.trim());
        if (error && error.code !== "user_not_found") throw error;
        setNotice("If this email has an account, a new reset code is on its way.");
      }
    });
  }

  const credentials = step === "credentials";
  const codeStep = step === "verify" || step === "recovery";
  const [heading, accent] = step === "credentials"
    ? signup ? ["Create your", "account"] : ["Welcome", "back"]
    : stepHeadings[step];

  return (
    <form method="post" onSubmit={submit}>
      <h1 className="text-[2.5rem] leading-tight font-medium tracking-tighter">
        {heading} <Serif className="text-[1.15em] text-blue-600 dark:text-blue-500">{accent}</Serif>
      </h1>
      {credentials && (
        <p className="mt-2 text-muted-foreground">
          {signup ? "Turn your ideas into shorts with AI voices and captions." : "Log in to pick up where you left off."}
        </p>
      )}
      <div className="mt-8" />
      {credentials && googleAuthEnabled && (
        <>
          <Button variant="outline" className="h-11 w-full rounded-full sm:h-11" disabled={pending || !authConfigured} onClick={() => {
            void run(async () => {
              const { error } = await getAuthClient().signInWithOAuth({
                provider: "google",
                options: { redirectTo: new URL("/auth/callback", window.location.origin).href },
              });
              if (error) throw error;
            });
          }}>
            <Image src="/brand/google.svg" alt="" width={18} height={18} unoptimized />
            Continue with Google
          </Button>
          <div className="my-5 flex items-center gap-3 text-sm text-muted-foreground before:flex-1 before:border-t after:flex-1 after:border-t">or</div>
        </>
      )}
      <fieldset key={step} disabled={pending} className="grid gap-5">
        {credentials && signup && (
          <Field id="name" label="Name" autoComplete="name" placeholder="What should we call you?" pattern=".*\S.*" />
        )}
        {(credentials || step === "forgot") && (
          <Field id="email" label="Email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} />
        )}
        {step === "forgot" && <p className="text-sm text-muted-foreground">We’ll email you a code to reset your password.</p>}
        {codeStep && (
          <>
            <p className="text-sm wrap-break-word text-muted-foreground">
              {step === "verify" ? "Enter the verification code sent to " : "If an account exists, we sent a reset code to "}
              <strong className="font-medium text-foreground">{email.trim()}</strong>.
            </p>
            <Field id="code" label={step === "verify" ? "Verification code" : "Reset code"} autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6,8}" placeholder="8-digit code" autoFocus onInput={(event) => {
              const input = event.currentTarget;
              input.value = input.value.replace(/\D/g, "").slice(0, 8);
            }} />
          </>
        )}
        {(credentials || step === "new-password") && (
          <Field id="password" label={step === "new-password" ? "New password" : "Password"} type="password" minLength={signup || step === "new-password" ? 8 : undefined} autoComplete={signup || step === "new-password" ? "new-password" : "current-password"} />
        )}
        {step === "new-password" && (
          <Field id="confirm-password" label="Confirm new password" type="password" minLength={8} autoComplete="new-password" />
        )}
        {credentials && !signup && (
          <button type="button" className={textButton} onClick={() => changeStep("forgot")}>Forgot password?</button>
        )}
        <Button type="submit" loading={pending} disabled={!authConfigured} className={cn(createButtonClass, "h-12 w-full justify-between pr-1.5 pl-5 sm:h-12")}>
          {labels[step]}
          <span className="grid size-9 place-items-center rounded-full bg-white text-blue-600">
            <ArrowRight aria-hidden className="motion-safe:transition-transform group-hover:translate-x-0.5" />
          </span>
        </Button>
        {!credentials && step !== "new-password" && (
          <div className="flex flex-wrap justify-between gap-2">
            <button type="button" className={textButton} onClick={() => changeStep(step === "recovery" ? "forgot" : "credentials")}>
              {codeStep ? "Change email" : "Back to log in"}
            </button>
            {codeStep && <button type="button" className={textButton} onClick={resend}>Resend code</button>}
          </div>
        )}
      </fieldset>
      {!authConfigured && <p className="mt-4 text-sm text-muted-foreground">Account access is currently unavailable.</p>}
      {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
      {notice && <p role="status" className="mt-4 text-sm text-muted-foreground">{notice}</p>}
    </form>
  );
}

function Field({ id, label, ...props }: React.ComponentProps<typeof Input> & { id: string; label: string }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} required className="rounded-xl py-1.5" {...props} />
    </div>
  );
}
