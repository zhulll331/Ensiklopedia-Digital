import Image from "next/image";
import Link from "next/link";
import { EdmbLogo } from "./EdmbLogo";

export interface FooterProps {
  customLogoUrl?: string | null;
  contactOrgName?: string;
  contactEmail?: string;
}

export function Footer({
  customLogoUrl,
  contactOrgName = "[Nama Pengelola Resmi — belum diisi]",
  contactEmail = "[Email Kontak Privasi — belum diisi]",
}: FooterProps = {}) {
  return (
    <footer className="mt-16 bg-[#26231f] pb-24 text-[#f3ede2] lg:pb-0">
      <div className="mx-auto max-w-[75rem] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <EdmbLogo
                variant="on-dark"
                size={38}
                customLogoUrl={customLogoUrl}
              />
              <h2 className="font-[family-name:var(--font-jakarta)] text-lg font-bold text-white">
                Ensiklopedia Digital Megalitik Banyuwangi
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-[#efeae2]">
              Sumber belajar budaya megalitik Banyuwangi untuk siswa kelas III
              dan IV SD serta pendampingan guru.
            </p>
            <p className="text-xs leading-relaxed text-[#d6cec1]">
              Peta hanya menampilkan perkiraan wilayah umum untuk melindungi
              kelestarian tinggalan arkeologi.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-base font-bold text-white">Tautan Penting</h3>
            <ul className="flex list-none flex-col gap-2 p-0 text-sm">
              <li>
                <Link href="/tentang" className="text-[#f3ede2] underline">
                  Tentang &amp; Tim Penyusun
                </Link>
              </li>
              <li>
                <Link href="/unduhan" className="text-[#f3ede2] underline">
                  Pusat Unduhan
                </Link>
              </li>
              <li>
                <Link href="/guru" className="text-[#f3ede2] underline">
                  Portal Guru
                </Link>
              </li>
              <li>
                <Link href="/tentang#privasi" className="text-[#f3ede2] underline">
                  Kebijakan Privasi &amp; Koreksi Konten
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-base font-bold text-white">Pengelola &amp; Dukungan</h3>
            <p className="text-sm text-[#efeae2]">
              Pengelola: {contactOrgName}
              <br />
              Kontak privasi: {contactEmail}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Image
                src="/images/logos/kemenbud-01-white.webp"
                alt="Logo Kementerian Kebudayaan"
                width={640}
                height={350}
                className="h-10 w-auto object-contain"
              />
              <Image
                src="/images/logos/lpdp-white.webp"
                alt="Logo LPDP"
                width={640}
                height={320}
                className="h-10 w-auto object-contain"
              />
              <Image
                src="/images/logos/dana-indonesiana-white.webp"
                alt="Logo Dana Indonesiana"
                width={640}
                height={157}
                className="h-10 w-auto object-contain"
              />
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/15 pt-6 text-xs text-[#d6cec1] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Ensiklopedia Digital Megalitik
            Banyuwangi. Disiapkan sesuai spesifikasi PRD v1.0.
          </p>
          <p>
            Ikon antarmuka (UIcons) oleh{" "}
            <a
              href="https://www.flaticon.com/uicons"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#f3ede2] underline"
            >
              Flaticon
            </a>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
