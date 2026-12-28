import type { ActivityId } from '../types';

interface BankCompleteProps {
  activity: ActivityId;
  icon: string;
  eyebrow: string;
  total: number;
  noun: string;
}

/** Shown when every item of a challenge bank has been completed. */
export default function BankComplete({
  activity,
  icon,
  eyebrow,
  total,
  noun,
}: BankCompleteProps) {
  return (
    <main className="workspace is-complete" data-complete={activity}>
      <section className="problem-panel" aria-labelledby="bank-complete-title">
        <span className="problem-watermark" aria-hidden="true">
          {icon}
        </span>
        <div className="problem-inner">
          <div className="problem-topline">
            <span className="eyebrow">{eyebrow}</span>
            <span className="problem-count">Terminé</span>
          </div>
          <h1 id="bank-complete-title">Banque terminée</h1>
          <p className="bank-complete-text">
            Bravo ! Tu as terminé les {total.toLocaleString('fr-FR')} {noun}. Tu ne les
            reverras plus.
          </p>
          <p className="bank-complete-text">
            Tu peux choisir un autre défi avec les onglets.
          </p>
        </div>
      </section>
    </main>
  );
}
