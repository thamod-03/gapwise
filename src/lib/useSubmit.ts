import { useState } from 'react';
import { InputError } from './errors';

/** Runs a save, turning a failure into a message to show beside the form. */
export function useSubmit() {
  const [error, setError] = useState('');

  async function submit(save: () => Promise<unknown>): Promise<boolean> {
    try {
      await save();
      setError('');
      return true;
    } catch (cause) {
      if (!(cause instanceof InputError)) console.error(cause);
      setError(
        cause instanceof InputError
          ? cause.message
          : 'That could not be saved. Check that your device has free space, then try again.',
      );
      return false;
    }
  }

  return { error, submit };
}
