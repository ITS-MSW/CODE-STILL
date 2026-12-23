"use client";

import { Button } from "@/components/base/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/base/field";
import { Fieldset, FieldsetLegend } from "@/components/base/fieldset";
import { Form } from "@/components/base/form";
import { Input } from "@/components/base/input";

export default function FieldPreview() {
  return (
    <Form className="flex w-full max-w-sm flex-col gap-5" onSubmit={(e) => e.preventDefault()}>
      <Fieldset className="flex flex-col gap-4">
        <FieldsetLegend>Billing details</FieldsetLegend>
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
      </Fieldset>
      <Button className="self-start" size="sm" type="submit">
        Save details
      </Button>
    </Form>
  );
}
