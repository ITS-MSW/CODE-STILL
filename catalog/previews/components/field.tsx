"use client";

import { Button } from "@/components/base/button";
import { Field, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/base/field";
import { Input } from "@/components/base/input";

export default function FieldPreview() {
  return (
    <form className="flex w-full max-w-sm flex-col gap-5" noValidate onSubmit={(event) => event.preventDefault()}>
      <FieldSet>
        <FieldLegend>Billing details</FieldLegend>
        <Field name="company">
          <FieldLabel>Legal name</FieldLabel>
          <Input placeholder="Northwind Analytics SARL" required />
          <FieldDescription>Shown on every invoice.</FieldDescription>
          <FieldError>Add the company’s legal name.</FieldError>
        </Field>
        <Field name="email">
          <FieldLabel>Billing email</FieldLabel>
          <Input placeholder="finance@northwind.io" required type="email" />
          <FieldError>That email doesn’t look right.</FieldError>
        </Field>
      </FieldSet>
      <Button className="self-start" size="sm" type="submit">
        Save details
      </Button>
    </form>
  );
}
