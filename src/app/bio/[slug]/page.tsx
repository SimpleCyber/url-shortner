import { PublicBioPage } from '@/frontend/components/PublicBioPage';

export const dynamic = 'force-dynamic';

export default async function PublicBioRoutePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <PublicBioPage slug={slug} />;
}
