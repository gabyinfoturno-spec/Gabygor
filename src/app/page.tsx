import { SitePage } from '@/components/site/SitePage'

export const revalidate = 0 // Disable cache to always get fresh site settings

export default function Home() {
  return <SitePage />
}
