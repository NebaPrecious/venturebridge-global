import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IonIcon } from '@ionic/angular/ion-icon';
import { addIcons } from 'ionicons';
import { alertCircleOutline, checkmark, closeCircleOutline, informationCircleOutline } from 'ionicons/icons';

addIcons({ alertCircleOutline, checkmark, closeCircleOutline, informationCircleOutline });

export type NoticeTone = 'info' | 'success' | 'warning' | 'error' | 'neutral';

const ICONS: Record<NoticeTone, string> = {
  info: 'information-circle-outline',
  neutral: 'information-circle-outline',
  success: 'checkmark',
  warning: 'alert-circle-outline',
  error: 'close-circle-outline',
};

/**
 * An inline message box. Errors and warnings are announced at once (role="alert").
 * Put a "Try again" button in the `action` slot: `<ion-button vbNoticeAction>`.
 * Web only for now: it moves to libs/ui with `vb-icon` when the admin app needs it (Unit 09).
 */
@Component({
  selector: 'vb-notice',
  imports: [IonIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': "'notice notice-' + tone()",
    '[attr.role]': 'role()',
  },
  template: `
    <ion-icon class="notice-icon" [name]="icon()" aria-hidden="true" />
    <div class="notice-body">
      <div class="notice-text"><ng-content /></div>
      <ng-content select="[vbNoticeAction]" />
    </div>
  `,
  styleUrl: './notice.component.scss',
})
export class NoticeComponent {
  readonly tone = input<NoticeTone>('info');

  protected readonly icon = computed(() => ICONS[this.tone()]);
  protected readonly role = computed(() =>
    this.tone() === 'error' || this.tone() === 'warning' ? 'alert' : 'status',
  );
}
