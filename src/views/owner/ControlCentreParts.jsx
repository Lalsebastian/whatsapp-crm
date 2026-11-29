import { Plus } from 'lucide-react';
import { Panel, PanelBody, PanelHeader, PanelTitle } from '@/components/layout/Panel';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

/* Building blocks shared by the Control Centre tabs. */

export function ManagementPanel({ title, description, onCreate, createLabel, actions, children }) {
  return (
    <Panel className="min-h-[32rem]">
      <PanelHeader>
        <div><PanelTitle>{title}</PanelTitle><p className="text-muted-foreground text-xs">{description}</p></div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {actions}
          {onCreate ? <Button size="sm" onClick={onCreate}><Plus />{createLabel}</Button> : null}
        </div>
      </PanelHeader>
      <PanelBody scroll={false}>{children}</PanelBody>
    </Panel>
  );
}

export function EditorDialog({ title, description, error, pending, onClose, onSave, saveDisabled = false, saveLabel = 'Save changes', className, footer, children }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={cn('max-h-[92dvh] max-w-xl overflow-y-auto', className)}>
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
        <div className="space-y-4 py-2">{children}{error ? <p className="text-xs text-destructive">{error.message}</p> : null}</div>
        <DialogFooter>
          {footer}
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={pending || saveDisabled} onClick={onSave}>{pending ? 'Saving…' : saveLabel}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function Field({ label, children, className }) {
  return <Label className={cn('flex-col items-stretch gap-1.5 text-xs', className)}><span>{label}</span>{children}</Label>;
}
