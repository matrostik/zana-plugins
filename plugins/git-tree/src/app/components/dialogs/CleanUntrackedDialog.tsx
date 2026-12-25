import { useState } from 'react';
import { CheckboxField, GitDialog } from './GitDialog.js';
import type { GitDialogProps } from './dialog-types.js';

export function CleanUntrackedDialog({ host }: GitDialogProps<'clean-untracked'>) {
  const [includeDirectories, setIncludeDirectories] = useState(true);

  return (
    <GitDialog
      kind="clean-untracked"
      host={host}
      title="Clean Untracked Files"
      submit={{
        label: 'Clean Files',
        action: { kind: 'clean-untracked', includeDirectories }
      }}
    >
      <CheckboxField
        label="Include untracked directories (-d)"
        checked={includeDirectories}
        onChange={setIncludeDirectories}
      />
    </GitDialog>
  );
}
