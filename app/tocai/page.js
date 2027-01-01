import { redirect } from 'next/navigation';

// O Tocaí saiu de cima do HUB (2027-01-01): vai ser criado separado,
// em site próprio. Quem cair aqui volta pro HUB.
export default function TocaiSaiu() {
  redirect('/');
}
