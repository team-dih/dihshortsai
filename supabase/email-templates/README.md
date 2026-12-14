# Cliploom authentication emails

Paste each HTML file into its matching [Supabase email template](https://supabase.com/docs/guides/auth/auth-email-templates) and set the subject separately.

| Template | File | Subject |
| --- | --- | --- |
| Confirm sign up | [confirm-sign-up.html](confirm-sign-up.html) | Confirm your Cliploom email |
| Reset password | [reset-password.html](reset-password.html) | Reset your Cliploom password |
| Magic link or OTP | [magic-link.html](magic-link.html) | Your Cliploom sign-in link and code |

Signup and password reset use the code entry screens in Cliploom. The magic link template is for passwordless login when enabled in the app.

Preview with Supabase to render the code boxes. Six to eight digits appear individually. Other lengths appear together in one box. Email clients that block web fonts use their default sans-serif font.
