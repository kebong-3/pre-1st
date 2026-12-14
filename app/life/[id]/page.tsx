import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LifeClient from "@/components/life/LifeClient";
import { LIFE_BY_ID, LIFE_IDS, isLifeId } from "@/lib/life";

type Params = Promise<{ id: string }>;

export function generateStaticParams() {
  return LIFE_IDS.map((id) => ({ id }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const g = isLifeId(id) ? LIFE_BY_ID.get(id) : undefined;
  return { title: `${g?.title ?? "생활 놀이"} | 내일은 1학년` };
}

async function LifeRoute({ params }: { params: Params }) {
  const { id } = await params;
  if (!isLifeId(id)) notFound();
  return <LifeClient id={id} />;
}

export default function LifePage({ params }: { params: Params }) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center bg-amber-50 text-3xl" aria-busy="true">
          🌱
        </main>
      }
    >
      <LifeRoute params={params} />
    </Suspense>
  );
}
