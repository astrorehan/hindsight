import { Redirect } from 'expo-router'
import { useAppState } from '@/lib/store'

export default function Index() {
  const onboarded = useAppState((s) => !!s.session?.onboardedAt)
  return <Redirect href={onboarded ? '/journal' : '/onboarding'} />
}
