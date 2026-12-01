# Git Branching & Commit Workflow

Repository ini menggunakan struktur branch terproteksi dan standar **Conventional Commits** untuk menjaga riwayat perubahan tetap bersih dan terverifikasi CI.

## 1. Struktur Branch

| Branch | Tujuan | Proteksi |
| :--- | :--- | :--- |
| `main` | Branch produksi/rilis stabil | Protected: wajib Pull Request, wajib CI (`ci`) lulus, force-push & delete diblokir |
| `dev` | Branch integrasi pengembangan (staging/MVP) | Sumber PR menuju `main` |
| `feat` | Branch pengembangan fitur aplikasi (`@ssm/web`, `@ssm/api`, `@ssm/shared-types`) | Merge ke `dev` via Pull Request |
| `infra` | Branch infrastruktur (Docker, Compose, Nginx, CI/CD, deployment docs) | Merge ke `dev` via Pull Request |

> Untuk fitur atau perbaikan besar yang paralel, buat branch turunan dari `dev` dengan prefix `feat/<nama-fitur>`, `fix/<nama-bug>`, atau `infra/<nama-task>`, lalu ajukan PR ke `dev`.

## 2. Alur Kerja Harian

1. Pastikan bekerja di `dev`, `feat`, atau `infra` (jangan commit langsung ke `main`).
2. Commit perubahan dengan standar Conventional Commits.
3. Push ke remote dan buka Pull Request ke `dev` (atau dari `dev` ke `main` untuk rilis).
4. Pastikan GitHub Actions workflow `ci` (`build`, `lint`, `typecheck`, `test`) berstatus hijau sebelum merge.

## 3. Standar Commit (Conventional Commits)

Format:

```text
<type>(<scope>): <short imperative summary>
```

Tipe yang digunakan:
- `feat`: penambahan fitur baru atau skema domain
- `fix`: perbaikan bug
- `build`: perubahan build system, Dockerfile, dependency, atau Compose
- `ci`: perubahan workflow GitHub Actions
- `docs`: perubahan dokumentasi (`README.md`, `docs/`)
- `refactor`: restrukturisasi kode tanpa mengubah perilaku
- `test`: penambahan atau perbaikan test
- `chore`: konfigurasi repo, tooling, atau maintenance rutin

Contoh:
- `chore(repo): initialize pnpm + Turborepo monorepo foundation`
- `build(infra): add Dockerfiles, Compose stacks, Nginx, and CI`
- `feat(db): add TypeORM entities, migrations, and demo seed`
