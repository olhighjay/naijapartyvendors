#!/bin/sh
set -e

need_install=0
if [ ! -x node_modules/.bin/next ]; then
  need_install=1
elif [ ! -d node_modules/next-auth ] || [ ! -d node_modules/zustand ] || [ ! -d node_modules/zod ] || [ ! -d node_modules/bcryptjs ] || [ ! -d node_modules/nodemailer ]; then
  need_install=1
elif [ -f package-lock.json ] && [ package-lock.json -nt node_modules/.package-lock.json ]; then
  need_install=1
fi

if [ "$need_install" -eq 1 ]; then
  echo "Installing npm dependencies for Linux container..."
  npm install --include=optional --legacy-peer-deps
fi

arch="$(uname -m)"
if [ "$(uname -s)" = "Linux" ]; then
  case "$arch" in
    aarch64|arm64)
      oxide_pkg="@tailwindcss/oxide-linux-arm64-gnu"
      css_pkg="lightningcss-linux-arm64-gnu"
      css_native="lightningcss.linux-arm64-gnu.node"
      oxide_native="tailwindcss-oxide.linux-arm64-gnu.node"
      ;;
    x86_64)
      oxide_pkg="@tailwindcss/oxide-linux-x64-gnu"
      css_pkg="lightningcss-linux-x64-gnu"
      css_native="lightningcss.linux-x64-gnu.node"
      oxide_native="tailwindcss-oxide.linux-x64-gnu.node"
      ;;
    *)
      oxide_pkg=""
      css_pkg=""
      ;;
  esac

  if [ -n "$oxide_pkg" ]; then
    if [ ! -d "node_modules/$oxide_pkg" ]; then
      echo "Installing $oxide_pkg..."
      npm install --no-save --include=optional "$oxide_pkg"
    fi
    if [ ! -d "node_modules/$css_pkg" ]; then
      echo "Installing $css_pkg..."
      npm install --no-save --include=optional "$css_pkg"
    fi

    # Fallback copies for npm optional-deps resolution bugs.
    if [ -f "node_modules/$css_pkg/$css_native" ]; then
      find node_modules -type d -name lightningcss 2>/dev/null | while read -r css_dir; do
        if [ ! -f "$css_dir/$css_native" ]; then
          cp -f "node_modules/$css_pkg/$css_native" "$css_dir/$css_native"
        fi
      done
    fi

    if [ -f "node_modules/$oxide_pkg/$oxide_native" ] \
      && [ ! -f "node_modules/@tailwindcss/oxide/$oxide_native" ]; then
      cp -f "node_modules/$oxide_pkg/$oxide_native" \
        "node_modules/@tailwindcss/oxide/$oxide_native"
    fi
  fi
fi

echo "Generating Prisma client..."
npx prisma generate

rm -rf .next

echo "Waiting for Postgres..."
i=0
until node -e "
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
pool.query('SELECT 1')
  .then(() => pool.end())
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
"; do
  i=$((i + 1))
  if [ "$i" -ge 60 ]; then
    echo "Postgres did not become ready in time."
    exit 1
  fi
  sleep 1
done

echo "Postgres is ready."
npx prisma migrate deploy
npx prisma db seed
exec "$@"
