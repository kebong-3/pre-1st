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

export default async function TalePage({ params }: { params: Params }) {
  const { id } = await params;
  if (!TALE_BY_ID.has(id)) notFound();
  return <TaleClient id={id} />;
}
