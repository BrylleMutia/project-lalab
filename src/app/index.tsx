import { Redirect } from 'expo-router';
import React from 'react';

import { useAuth } from '@/providers/auth-provider';
import { getCurrentMembership } from '@/repositories/couple-repository';

export default function Index() {
  const { isDemo, loading, session } = useAuth();
  const [membershipChecked, setMembershipChecked] = React.useState(false);
  const [hasMembership, setHasMembership] = React.useState(false);

  React.useEffect(() => {
    if (loading || isDemo || !session) return;
    getCurrentMembership()
      .then((membership) => setHasMembership(Boolean(membership)))
      .catch(() => setHasMembership(false))
      .finally(() => setMembershipChecked(true));
  }, [isDemo, loading, session]);

  if (loading) return null;
  if (isDemo) return <Redirect href="/(tabs)/today" />;
  if (!session) return <Redirect href="/sign-in" />;
  if (!membershipChecked) return null;
  return <Redirect href={hasMembership ? '/(tabs)/today' : '/pairing'} />;
}
