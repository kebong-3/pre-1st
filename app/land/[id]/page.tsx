import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import LandClient from "@/components/stage/LandClient";
import { isLandId, LAND_IDS, LANDS } from "@/lib/stage-lands";

type Params = Promise<{ id: string }>;

export function generateStaticParams() {
  return LAND_IDS.map((id) => ({ id }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  return { title: `${LANDS.find((l) => l.id === id)?.name ?? "새 나라"} | 내일은 1학년` };
}

async function LandRoute({ params }: { params: Params }) {
  const { id } = await params;
  if (!isLandId(id)) notFound();
  return <LandClient id={id} />;
}

export default function LandPage({ params }: { params: Params }) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center bg-sky-100 text-5xl" aria-busy="true">
          🚂
        </main>
      }
    >
      <LandRoute params={params} />
    </Suspense>
  );
}
