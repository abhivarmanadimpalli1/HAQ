// Integration example only. Import reviewed SpotlightCard + CSS from React Bits first.
import SpotlightCard from '../components/react-bits/SpotlightCard';

export function PensionServiceCard() {
  return (
    <SpotlightCard className="pension-service" spotlightColor="rgba(83, 58, 253, 0.15)">
      <h2>Pension assistance</h2>
      <p>Confirm your details and prepare a letter you can review.</p>
      <a href="/start">Start your case</a>
    </SpotlightCard>
  );
}
