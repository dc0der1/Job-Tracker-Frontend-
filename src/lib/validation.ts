/**
 * Form validation shared by the client components and the server actions.
 *
 * The rules and messages mirror the Spring Boot backend so users see the same
 * wording whether a check fails in the browser or on the server:
 *   - CreateUserRequest.java (register)
 *   - UserService.signInUser (login)
 *   - CreateColumnRequest.java / UpdateColumnRequest.java (columns)
 *   - JobDetailsRequest.java (jobs)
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
  columnNameBlank: "Column name cannot be blank",
  columnNameLong: "Please make sure your column name is at most 30 characters.",
  sessionExpired: "Your session has expired. Please log in again.",
  serverUnreachable: "We couldn’t reach the server. Please check your connection and try again.",
  serverError: "Something went wrong on our side. Please try again in a moment.",
  tooManyRequests: "You’re doing that too often. Please try again in a few minutes.",
  resetLinkInvalid: "This reset link is invalid or has expired. Please ask for a new one.",
  confirmLinkInvalid:
    "This confirmation link has already been used or isn’t valid. If your email still isn’t confirmed, send a new link from your boards page.",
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

/** The email on the "forgot password" form. */
export function validateEmail(email: string): string | undefined {
  if (isBlank(email)) return MESSAGES.emailBlank;
  if (!EMAIL_PATTERN.test(email)) return MESSAGES.emailInvalid;
  return undefined;
}

/** A new password: the same rules as sign-up (ResetPasswordRequest uses CreateUserRequest's). */
export function validateNewPassword(password: string): string | undefined {
  if (password.length === 0) return MESSAGES.passwordEmpty;
  if (!PASSWORD_PATTERN.test(password)) return MESSAGES.passwordWeak;
  return undefined;
}

export function validateLogin(fields: LoginFields): FieldErrors<LoginFields> {
  const errors: FieldErrors<LoginFields> = {};
  if (isBlank(fields.email)) errors.email = MESSAGES.emailBlank;
  if (fields.password.length === 0) errors.password = MESSAGES.passwordEmpty;
  return errors;
}

/** Mirrors CreateColumnRequest / UpdateColumnRequest.name (@NotBlank, @Size(max = 30)). */
export const COLUMN_NAME_MAX = 30;

export function validateColumnName(name: string): string | undefined {
  const trimmed = name.trim();
  if (trimmed.length === 0) return MESSAGES.columnNameBlank;
  if (trimmed.length > COLUMN_NAME_MAX) return MESSAGES.columnNameLong;
  return undefined;
}

/** The job form's fields, as strings straight from the inputs ("" = left empty). */
export type JobFields = {
  company: string;
  position: string;
  appliedDate: string;
  description: string;
  contactName: string;
  contactRole: string;
  contactType: string;
  source: string;
  location: string;
  workMode: string;
  followUpDate: string;
  deadline: string;
};

/** Mirrors JobDetailsRequest: required fields and the @Size limits, with the same messages. */
export const JOB_LIMITS = {
  company: { max: 100, long: "Please make sure the company is at most 100 characters." },
  position: { max: 100, long: "Please make sure the position is at most 100 characters." },
  description: { max: 2000, long: "Please make sure the description is at most 2000 characters." },
  contactName: { max: 100, long: "Please make sure the contact's name is at most 100 characters." },
  contactRole: { max: 100, long: "Please make sure the contact's position is at most 100 characters." },
  source: { max: 500, long: "Please make sure the source is at most 500 characters." },
  location: { max: 100, long: "Please make sure the location is at most 100 characters." },
} as const satisfies Partial<Record<keyof JobFields, { max: number; long: string }>>;

export const JOB_MESSAGES = {
  companyBlank: "Company cannot be blank",
  positionBlank: "Position cannot be blank",
  dateInvalid: "Please enter a valid date.",
} as const;

export function validateJob(fields: JobFields): FieldErrors<JobFields> {
  const errors: FieldErrors<JobFields> = {};

  if (isBlank(fields.company)) errors.company = JOB_MESSAGES.companyBlank;
  if (isBlank(fields.position)) errors.position = JOB_MESSAGES.positionBlank;

  for (const [field, { max, long }] of Object.entries(JOB_LIMITS) as [keyof typeof JOB_LIMITS, { max: number; long: string }][]) {
    if (!errors[field] && fields[field].trim().length > max) errors[field] = long;
  }

  for (const field of ["appliedDate", "followUpDate", "deadline"] as const) {
    if (fields[field] && !/^\d{4}-\d{2}-\d{2}$/.test(fields[field])) errors[field] = JOB_MESSAGES.dateInvalid;
  }

  return errors;
}

/** Mirrors CreateKanbanRequest / UpdateKanbanRequest. */
export type BoardFields = { title: string; description: string };

export const BOARD_LIMITS = { titleMin: 4, titleMax: 50, descriptionMax: 255 } as const;

export const BOARD_MESSAGES = {
  titleBlank: "Kanban title cannot be blank",
  titleSize: "Please make sure your kanban title is between 4-50 characters",
  descriptionLong: "Please make sure your kanban description is at most 255 characters.",
} as const;

export function validateBoard(fields: BoardFields): FieldErrors<BoardFields> {
  const errors: FieldErrors<BoardFields> = {};
  const title = fields.title.trim();
  if (title.length === 0) errors.title = BOARD_MESSAGES.titleBlank;
  else if (title.length < BOARD_LIMITS.titleMin || title.length > BOARD_LIMITS.titleMax) errors.title = BOARD_MESSAGES.titleSize;
  if (fields.description.trim().length > BOARD_LIMITS.descriptionMax) errors.description = BOARD_MESSAGES.descriptionLong;
  return errors;
}

export const hasErrors =(errors: object) => Object.keys(errors).length > 0;
