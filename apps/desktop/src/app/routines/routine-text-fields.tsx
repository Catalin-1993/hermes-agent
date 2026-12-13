import { Field, FieldHint } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

import { useRoutinesCopy } from './routines-copy'

interface TextFieldProps {
  onChange: (value: string) => void
  value: string
}

export function NameField({ onChange, value }: TextFieldProps) {
  const copy = useRoutinesCopy()

  return (
    <Field htmlFor="routine-name" label={copy.name} optional optionalLabel={copy.optional}>
      <Input
        id="routine-name"
        onChange={event => onChange(event.target.value)}
        placeholder={copy.namePlaceholder}
        value={value}
      />
    </Field>
  )
}

interface InstructionFieldProps extends TextFieldProps {
  invalid: boolean
  /** A script-only routine has no instruction: the field says what it does instead. */
  scriptOnly: boolean
}

export function InstructionField({ invalid, onChange, scriptOnly, value }: InstructionFieldProps) {
  const copy = useRoutinesCopy()

  if (scriptOnly && !value) {
    return (
      <Field label={copy.instruction}>
        <FieldHint>{copy.scriptRoutine}</FieldHint>
      </Field>
    )
  }

  return (
    <Field htmlFor="routine-instruction" label={copy.instruction}>
      <Textarea
        aria-describedby={invalid ? 'routine-instruction-error' : undefined}
        aria-invalid={invalid || undefined}
        className="routines-instruction-input"
        id="routine-instruction"
        onChange={event => onChange(event.target.value)}
        placeholder={copy.instructionPlaceholder}
        value={value}
      />
      {invalid && (
        <span id="routine-instruction-error">
          <FieldHint error>{copy.instructionRequired}</FieldHint>
        </span>
      )}
    </Field>
  )
}
