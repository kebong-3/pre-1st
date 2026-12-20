import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TaleClient from "@/components/tale/TaleClient";
import { TALE, TALE_BY_ID } from "@/lib/tale";

type Params = Promise<{ id: string }>;

export function generateStaticParams() {
  return TALE.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  return { title: `${TALE_BY_ID.get(id)?.title ?? "호떡이 이야기"} | 내일은 1학년` };
}

async function TaleRoute({ params }: { params: Params }) {
  const { id } = await params;
  if (!TALE_BY_ID.has(id)) notFound();
  return <TaleClient id={id} />;
}

export default function TalePage({ params }: { params: Params }) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center bg-amber-50 text-3xl" aria-busy="true">
          🐾
        </main>
      }
    >
      <TaleRoute params={params} />
    </Suspense>
  );
}
