/**
 * Form validation shared by the auth forms (client) and the auth server actions.
 *
 * The rules and messages mirror the Spring Boot backend so users see the same
 * wording whether a check fails in the browser or on the server:
 *   - CreateUserRequest.java (register)
 *   - UserService.signInUser (login)
 */

export const MESSAGES = {
  usernameBlank: "Username cannot be blank",
  usernameSize: "Please make sure your name is between 4-20 characters.",
  emailBlank: "Email cannot be blank",
  emailInvalid: "Invalid email",
  emailTaken: "This email is already taken!",
  passwordEmpty: "Password cannot be empty",
  passwordWeak:
    "Your password has to have all these criteria. At least one upper & lowercase, number, special symbol and 8 characters long.",
  invalidLogin: "Invalid email or password",
  serverUnreachable: "We couldn’t reach the server. Please check your connection and try again.",
  serverError: "Something went wrong on our side. Please try again in a moment.",
} as const;

// Same regex as the @Pattern on CreateUserRequest.password.
const PASSWORD_PATTERN = /^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/;

// Close to Hibernate's @Email: something@something, no spaces. The backend
// stays the final authority and its message is shown if it disagrees.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/;

export type RegisterFields = { username: string; email: string; password: string };
export type LoginFields = { email: string; password: string };
export type FieldErrors<T> = Partial<Record<keyof T, string>>;

const isBlank = (value: string) => value.trim().length === 0;

export function validateRegister(fields: RegisterFields): FieldErrors<RegisterFields> {
  const errors: FieldErrors<RegisterFields> = {};

  if (isBlank(fields.username)) errors.username = MESSAGES.usernameBlank;
  else if (fields.username.length < 4 || fields.username.length > 20) errors.username = MESSAGES.usernameSize;

  if (isBlank(fields.email)) errors.email = MESSAGES.emailBlank;
  else if (!EMAIL_PATTERN.test(fields.email)) errors.email = MESSAGES.emailInvalid;

  if (fields.password.length === 0) errors.password = MESSAGES.passwordEmpty;
  else if (!PASSWORD_PATTERN.test(fields.password)) errors.password = MESSAGES.passwordWeak;

  return errors;
}

export function validateLogin(fields: LoginFields): FieldErrors<LoginFields> {
  const errors: FieldErrors<LoginFields> = {};
  if (isBlank(fields.email)) errors.email = MESSAGES.emailBlank;
  if (fields.password.length === 0) errors.password = MESSAGES.passwordEmpty;
  return errors;
}

export const hasErrors = (errors: object) => Object.keys(errors).length > 0;
