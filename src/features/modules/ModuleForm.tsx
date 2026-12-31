import { useId, useState, type FormEvent } from 'react';
import type { Confidence } from '../../db/db';
import { useSubmit } from '../../lib/useSubmit';
import type { ModuleDetails } from './moduleStore';

const levels: Confidence[] = [1, 2, 3, 4, 5];
const blank: ModuleDetails = { name: '', confidence: 3 };

interface ModuleFormProps {
  initial?: ModuleDetails;
  submitLabel: string;
  onSave: (details: ModuleDetails) => Promise<unknown>;
  onCancel?: () => void;
}

export function ModuleForm({
  initial = blank,
  submitLabel,
  onSave,
  onCancel,
}: ModuleFormProps) {
  const id = useId();
  const [details, setDetails] = useState(initial);
  const { error, submit } = useSubmit();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (await submit(() => onSave(details))) setDetails(initial);
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)}>
      <label htmlFor={`${id}-name`}>Module name</label>
      <input
        id={`${id}-name`}
        value={details.name}
        maxLength={80}
        autoComplete="off"
        onChange={(event) => setDetails({ ...details, name: event.target.value })}
      />
      <fieldset>
        <legend>Confidence, from 1 (lost) to 5 (exam ready)</legend>
        <div className="levels">
          {levels.map((level) => (
            <label key={level}>
              <input
                type="radio"
                name={`${id}-confidence`}
                checked={details.confidence === level}
                onChange={() => setDetails({ ...details, confidence: level })}
              />
              <span>{level}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button type="submit">{submitLabel}</button>
        {onCancel && (
          <button type="button" className="quiet" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
