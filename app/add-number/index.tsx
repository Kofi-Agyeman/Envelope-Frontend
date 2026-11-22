import { useRouter } from 'expo-router';
import { useEffect } from 'react';

export default function AddNumberIndex() {
  const router = useRouter();
  useEffect(() => {
    void router.replace('/add-number/MTN');
  }, [router]);
  return null;
}
