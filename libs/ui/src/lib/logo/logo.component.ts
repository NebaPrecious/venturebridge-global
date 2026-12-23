import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The VentureBridge Global bridge mark: a gold arch and pillars over a light deck.
 * Designed for navy (`inverse`) backgrounds. Colours come from tokens only.
 */
@Component({
  selector: 'vb-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'img',
    '[attr.aria-label]': 'label()',
  },
  template: `
    <svg viewBox="0 0 40 30" focusable="false" aria-hidden="true">
      <path class="arch" d="M3 24 Q20 -4 37 24" />
      <path class="deck" d="M1 24 H39" />
      <path class="pillars" d="M11 24 V13.5 M20 24 V10 M29 24 V13.5" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      width: 48px;
      height: 36px;
    }

    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
      fill: none;
      stroke-linecap: round;
    }

    .arch {
      stroke: var(--vb-gold);
      stroke-width: 2.6;
    }

    .deck {
      stroke: var(--vb-inverse-foreground);
      stroke-width: 2.6;
    }

    .pillars {
      stroke: var(--vb-gold);
      stroke-width: 1.6;
    }
  `,
})
export class LogoComponent {
  /** Accessible name, from i18n (`welcome.logoLabel`). */
  readonly label = input.required<string>();
}
