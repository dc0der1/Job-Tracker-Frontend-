"use client";

import { COLUMN_NAME_MAX, validateColumnName } from "@/lib/validation";
import { NameField, type NameFieldProps } from "@/components/ui/NameField";

type ColumnNameFieldProps = Omit<NameFieldProps, "validate" | "maxLength" | "placeholder">;

/** Text field for naming a column, with the same validation as the backend. */
export function ColumnNameField(props: ColumnNameFieldProps) {
  return <NameField {...props} validate={validateColumnName} maxLength={COLUMN_NAME_MAX} placeholder="Column name" />;
}
