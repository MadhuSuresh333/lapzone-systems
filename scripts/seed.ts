import { createClient } from "@supabase/supabase-js";
import zlib from "node:zlib";
import fs from "node:fs";
import path from "node:path";

// Load .env.local or .env if present
for (const envFile of [".env.local", ".env"]) {
  const fullPath = path.resolve(process.cwd(), envFile);
  if (fs.existsSync(fullPath)) {
    const content = fs.readFileSync(fullPath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  }
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const adminEmail = process.env.ADMIN_EMAIL || "admin@lapzonesystems.in";
const adminPassword = process.env.ADMIN_PASSWORD;
const adminName = process.env.ADMIN_NAME || "Lapzone Admin";

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

if (!adminPassword || adminPassword.length < 8) {
  console.error("Missing ADMIN_PASSWORD (must be at least 8 characters).");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]!;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function generateProductPng(
  bgRgb: [number, number, number],
  accentRgb: [number, number, number],
  variant: number
): Buffer {
  const width = 800;
  const height = 600;
  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(rowSize * height);
  const cx = width / 2;
  const cy = height / 2;

  for (let y = 0; y < height; y++) {
    const rowStart = y * rowSize;
    raw[rowStart] = 0;
    const grad = y / height;
    for (let x = 0; x < width; x++) {
      const px = rowStart + 1 + x * 3;
      let r = Math.round(bgRgb[0] * (1 - grad * 0.12));
      let g = Math.round(bgRgb[1] * (1 - grad * 0.12));
      let b = Math.round(bgRgb[2] * (1 - grad * 0.12));

      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < 185 && dist > 176) {
        r = accentRgb[0];
        g = accentRgb[1];
        b = accentRgb[2];
      } else if (variant % 3 === 0) {
        // Laptop silhouette
        const inScreen = Math.abs(dx) < 130 && dy > -120 && dy < 40;
        const inBezel = Math.abs(dx) < 112 && dy > -104 && dy < 24;
        const inBase = Math.abs(dx) < 155 && dy >= 42 && dy < 66;
        if (inScreen || inBase) {
          r = accentRgb[0];
          g = accentRgb[1];
          b = accentRgb[2];
        }
        if (inBezel) {
          r = 250;
          g = 247;
          b = 242;
        }
      } else if (variant % 3 === 1) {
        // Desktop Tower + Monitor silhouette
        const inMonitor = Math.abs(dx + 45) < 110 && dy > -100 && dy < 40;
        const inDisplay = Math.abs(dx + 45) < 94 && dy > -86 && dy < 26;
        const inTower = dx > 85 && dx < 165 && dy > -110 && dy < 75;
        if (inMonitor || inTower) {
          r = accentRgb[0];
          g = accentRgb[1];
          b = accentRgb[2];
        }
        if (inDisplay) {
          r = 250;
          g = 247;
          b = 242;
        }
      } else {
        // Accessory / SSD / Router / Dock silhouette
        const inBody = Math.abs(dx) < 140 && Math.abs(dy) < 75;
        const inStripe = Math.abs(dx) < 110 && Math.abs(dy) < 14;
        if (inBody) {
          r = accentRgb[0];
          g = accentRgb[1];
          b = accentRgb[2];
        }
        if (inStripe) {
          r = 250;
          g = 247;
          b = 242;
        }
      }

      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const idat = zlib.deflateSync(raw, { level: 6 });

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

async function ensureAdminUser() {
  const { data: usersPage, error: listErr } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });
  if (listErr) throw listErr;

  let userId = usersPage.users.find(
    (u) => u.email?.toLowerCase() === adminEmail.toLowerCase()
  )?.id;

  if (!userId) {
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: { full_name: adminName },
    });
    if (createErr || !created.user) throw createErr || new Error("Failed creating admin user");
    userId = created.user.id;
    console.log(`Created admin auth user: ${adminEmail}`);
  } else {
    console.log(`Admin auth user already exists: ${adminEmail}`);
  }

  const { error: profErr } = await supabase.from("profiles").upsert({
    id: userId,
    full_name: adminName,
    role: "admin",
    city_area: "Adyar, Chennai",
  });
  if (profErr) throw profErr;
  console.log("Verified admin profile role = 'admin'.");
}

async function seed() {
  console.log("Starting Lapzone Systems Sales & Service seed...");
  await ensureAdminUser();

  const categoriesData = [
    {
      name: "Laptops & Ultrabooks",
      name_ta: "லேப்டாப்கள்",
      slug: "laptops-ultrabooks",
      description: "Business, student, coding, and creator laptops pre-checked by Lapzone engineers.",
      sort_order: 1,
    },
    {
      name: "Desktops & Workstations",
      name_ta: "டெஸ்க்டாப்கள்",
      slug: "desktops-workstations",
      description: "Custom towers, compact office PCs, and creator workstations built with latest tech.",
      sort_order: 2,
    },
    {
      name: "Storage, RAM & Upgrades",
      name_ta: "SSD, RAM & மேம்படுத்தல்கள்",
      slug: "storage-ram-upgrades",
      description: "Gen4 NVMe SSDs, DDR5/DDR4 memory kits, and genuine laptop batteries & chargers.",
      sort_order: 3,
    },
    {
      name: "Monitors, Networking & Peripherals",
      name_ta: "திரைகள் & உதிரிபாகங்கள்",
      slug: "monitors-peripherals",
      description: "QHD IPS monitors, USB-C docks, mechanical keyboards, Wi-Fi 6E routers, and UPS backup.",
      sort_order: 4,
    },
  ];

  const { data: cats, error: catErr } = await supabase
    .from("categories")
    .upsert(categoriesData, { onConflict: "slug" })
    .select("*");
  if (catErr) throw catErr;

  const catMap = new Map((cats ?? []).map((c) => [c.slug, c.id]));

  const productsSeed = [
    {
      sku: "LZ-LAP-1401",
      slug: "lapzone-probook-14-business-laptop",
      categorySlug: "laptops-ultrabooks",
      name: "Lapzone ProBook 14 Business Laptop (i5 13th Gen / 16GB / 512GB)",
      name_ta: "லேப்ஜோன் ப்ரோபுக் 14 பிசினஸ் லேப்டாப்",
      short_description:
        "14\" FHD+ anti-glare IPS display, Intel Core i5 13th Gen, 16GB RAM, 512GB NVMe SSD & Windows 11 Pro.",
      description:
        "Pre-tuned and stress-tested by Lapzone engineers for smooth office productivity, tally/accounting, and multi-tab cloud workflows. Includes zero-bloat OS setup and free data transfer from your old machine.",
      price_inr: 52990,
      compare_at_inr: 59990,
      stock: 11,
      warranty: "1 Year Onsite + 1 Year Lapzone Care Checkup",
      featured: true,
      specs: {
        Processor: "Intel Core i5-1335U (10-Core)",
        Memory: "16GB DDR4 (Upgradeable)",
        Storage: "512GB PCIe Gen4 NVMe SSD",
        Display: '14" FHD+ Anti-Glare IPS',
      },
      palette: [[245, 239, 230], [200, 75, 49]] as [[number, number, number], [number, number, number]],
    },
    {
      sku: "LZ-DSK-7040",
      slug: "lapzone-ryzen-7-creator-desktop-tower",
      categorySlug: "desktops-workstations",
      name: "Lapzone Ryzen 7 Creator Desktop Tower (32GB / 1TB / RTX 4060)",
      name_ta: "லேப்ஜோன் ரைசன் 7 கிரியேட்டர் டெஸ்க்டாப்",
      short_description:
        "AMD Ryzen 7 7700, 32GB DDR5, 1TB Gen4 NVMe, NVIDIA RTX 4060 8GB & 80+ Gold PSU.",
      description:
        "Custom-assembled with clean airflow cable routing and 24-hour thermal burn-in testing at our service lab. Built for 4K video editing, CAD, 3D rendering, and AI workloads.",
      price_inr: 84500,
      compare_at_inr: 94000,
      stock: 6,
      warranty: "3 Years Component Warranty + Free Annual Dust Cleaning",
      featured: true,
      specs: {
        Processor: "AMD Ryzen 7 7700 (8-Core / 16-Thread)",
        Graphics: "NVIDIA GeForce RTX 4060 8GB",
        Memory: "32GB DDR5 5600MHz",
        Storage: "1TB PCIe Gen4 NVMe SSD",
      },
      palette: [[236, 240, 235], [45, 106, 79]] as [[number, number, number], [number, number, number]],
    },
    {
      sku: "LZ-DSK-3012",
      slug: "compact-office-desktop-bundle-24-ips",
      categorySlug: "desktops-workstations",
      name: 'Compact Office Desktop + 24" IPS Monitor Bundle',
      name_ta: "ஆபீஸ் டெஸ்க்டாப் + 24\" திரை தொகுப்பு",
      short_description:
        'Ready-to-work Core i5 desktop with 16GB RAM, 512GB SSD, 24" IPS display & wireless keyboard/mouse.',
      description:
        "Complete end-to-end workstation bundle for startups, clinics, and home offices. Delivered with pre-installed drivers and optional doorstep cabling setup.",
      price_inr: 44990,
      compare_at_inr: 51500,
      stock: 9,
      warranty: "2 Years Lapzone Support Warranty",
      featured: true,
      specs: {
        Processor: "Intel Core i5 12th Gen",
        Memory: "16GB DDR4",
        Storage: "512GB NVMe SSD",
        Monitor: '24" Full HD 100Hz IPS',
      },
      palette: [[235, 243, 246], [36, 99, 130]] as [[number, number, number], [number, number, number]],
    },
    {
      sku: "LZ-LAP-1508",
      slug: "aerobook-15-student-coding-laptop",
      categorySlug: "laptops-ultrabooks",
      name: "AeroBook 15 Student & Coding Laptop (Ryzen 5 / 16GB / 512GB)",
      name_ta: "ஏரோபுக் 15 மாணவர் & கோடிங் லேப்டாப்",
      short_description:
        "Lightweight 1.55 kg aluminum chassis, Ryzen 5 7530U, backlit keyboard & Type-C charging.",
      description:
        "Engineered for engineering students, developers, and remote professionals seeking maximum battery life and crisp keyboard feedback at a lower cost.",
      price_inr: 41990,
      compare_at_inr: 47990,
      stock: 4, // Low stock!
      warranty: "1 Year Manufacturer + Lapzone Service Priority",
      featured: true,
      specs: {
        Processor: "AMD Ryzen 5 7530U",
        Memory: "16GB RAM",
        Storage: "512GB NVMe SSD",
        Weight: "1.55 kg",
      },
      palette: [[248, 237, 227], [180, 92, 52]] as [[number, number, number], [number, number, number]],
    },
    {
      sku: "LZ-MON-2701",
      slug: "ultraview-27-qhd-usbc-ips-monitor",
      categorySlug: "monitors-peripherals",
      name: 'UltraView 27" QHD 100Hz USB-C IPS Monitor',
      name_ta: 'அல்ட்ராவியூ 27" QHD USB-C மானிட்டர்',
      short_description:
        "2560x1440 sharp workspace with single-cable 65W USB-C laptop charging and height-adjustable stand.",
      description:
        "Connect and charge your laptop with a single USB-C cable while enjoying 99% sRGB colour accuracy and flicker-free eye care.",
      price_inr: 18499,
      compare_at_inr: 22990,
      stock: 13,
      warranty: "3 Years Onsite Panel Replacement",
      featured: true,
      specs: {
        Resolution: "2560 x 1440 (QHD)",
        "Refresh Rate": "100 Hz",
        Connectivity: "USB-C 65W PD, HDMI 2.0, DisplayPort",
        Ergonomics: "Height, Tilt & Pivot Stand",
      },
      palette: [[238, 241, 240], [54, 73, 88]] as [[number, number, number], [number, number, number]],
    },
    {
      sku: "LZ-SSD-1000",
      slug: "1tb-pcie-gen4-nvme-upgrade-ssd",
      categorySlug: "storage-ram-upgrades",
      name: "1TB PCIe Gen4 NVMe M.2 Upgrade SSD (5000 MB/s)",
      name_ta: "1TB PCIe Gen4 NVMe SSD",
      short_description:
        "Revive slow laptops and desktops with instant boot times and zero-data-loss OS cloning option.",
      description:
        "High-endurance TLC NAND NVMe M.2 2280 SSD ideal for Windows/Linux OS drives and heavy project storage. Pair with our SSD Upgrade Service for full cloning.",
      price_inr: 5899,
      compare_at_inr: 7499,
      stock: 25,
      warranty: "5 Years Replacement Warranty",
      featured: false,
      specs: {
        Capacity: "1 TB (M.2 2280)",
        Interface: "PCIe Gen4 x4 NVMe",
        "Read Speed": "Up to 5,000 MB/s",
      },
      palette: [[242, 239, 236], [190, 72, 48]] as [[number, number, number], [number, number, number]],
    },
    {
      sku: "LZ-RAM-1656",
      slug: "16gb-ddr5-5600mhz-laptop-ram-module",
      categorySlug: "storage-ram-upgrades",
      name: "16GB DDR5 5600MHz Laptop SO-DIMM Memory Module",
      name_ta: "16GB DDR5 லேப்டாப் RAM",
      short_description:
        "Boost multitasking, virtual machines, and browser tabs with tested JEDEC DDR5 laptop memory.",
      description:
        "Compatible with 12th/13th/14th Gen Intel and Ryzen 7000/8000 series DDR5 laptops. Free compatibility check at our store or via WhatsApp.",
      price_inr: 4199,
      compare_at_inr: 5200,
      stock: 18,
      warranty: "Limited Lifetime Warranty",
      featured: false,
      specs: {
        Capacity: "16 GB Single Module",
        Type: "DDR5 SO-DIMM (262-pin)",
        Speed: "5600 MT/s",
      },
      palette: [[240, 242, 244], [90, 102, 112]] as [[number, number, number], [number, number, number]],
    },
    {
      sku: "LZ-DOCK-110",
      slug: "lapzone-11-in-1-usbc-4k-hub",
      categorySlug: "monitors-peripherals",
      name: "Lapzone 11-in-1 Aluminum USB-C 4K Dual-Display Dock",
      name_ta: "11-in-1 USB-C 4K டாக்கிங் ஸ்டேஷன்",
      short_description:
        "Dual HDMI + VGA, Gigabit Ethernet, 100W PD pass-through, SD/TF & 3x USB 3.0 ports.",
      description:
        "Turn any USB-C laptop into a full multi-monitor desktop workstation without tangled adapters.",
      price_inr: 3499,
      compare_at_inr: 4499,
      stock: 20,
      warranty: "1 Year Replacement Warranty",
      featured: false,
      specs: {
        Ports: "2x HDMI 4K, RJ45 GbE, 100W PD, 3x USB 3.0, SD/TF",
        Body: "CNC Anodized Aluminum",
      },
      palette: [[235, 234, 232], [44, 44, 48]] as [[number, number, number], [number, number, number]],
    },
    {
      sku: "LZ-KEY-440",
      slug: "ergomech-wireless-keyboard-silent-mouse",
      categorySlug: "monitors-peripherals",
      name: "ErgoMech Wireless Mechanical Keyboard & Silent Mouse Combo",
      name_ta: "வயர்லெஸ் மெக்கானிக்கல் கீபோர்டு & மவுஸ்",
      short_description:
        "Multi-device Bluetooth + 2.4GHz wireless hot-swappable keyboard paired with ergonomic mouse.",
      description:
        "Switch seamlessly between your desktop, laptop, and tablet while typing comfortably through long workdays.",
      price_inr: 3999,
      compare_at_inr: 4990,
      stock: 3, // Low stock!
      warranty: "1 Year Lapzone Warranty",
      featured: false,
      specs: {
        Connectivity: "Bluetooth 5.1 + 2.4GHz USB Receiver",
        Battery: "USB-C Rechargeable (Up to 60 days)",
      },
      palette: [[249, 243, 232], [180, 122, 48]] as [[number, number, number], [number, number, number]],
    },
    {
      sku: "LZ-NET-6000",
      slug: "tri-band-wifi-6e-gigabit-mesh-router",
      categorySlug: "monitors-peripherals",
      name: "Tri-Band Wi-Fi 6E Gigabit Router (AXE5400)",
      name_ta: "Wi-Fi 6E கிகாபிட் ரவுட்டர்",
      short_description:
        "Zero-lag 6GHz wireless coverage up to 2,500 sq.ft for remote work, backups & streaming.",
      description:
        "Equipped with 2.5G WAN port, 4x Gigabit LAN ports, and WPA3 security for apartments and home offices.",
      price_inr: 6999,
      compare_at_inr: 8990,
      stock: 0, // Out of stock for Notify-Me testing!
      warranty: "2 Years Replacement Warranty",
      featured: true,
      specs: {
        Standard: "Wi-Fi 6E (802.11ax) Tri-Band",
        Speed: "Up to 5.4 Gbps",
        Ports: "1x 2.5G WAN + 4x Gigabit LAN",
      },
      palette: [[244, 240, 235], [45, 106, 79]] as [[number, number, number], [number, number, number]],
    },
    {
      sku: "LZ-UPS-1100",
      slug: "puresine-1100va-desktop-backup-ups",
      categorySlug: "storage-ram-upgrades",
      name: "PureSine 1100VA Line-Interactive Desktop UPS",
      name_ta: "1100VA டெஸ்க்டாப் UPS",
      short_description:
        "Automatic voltage regulation & 25–40 min backup protecting desktops, monitors & Wi-Fi routers.",
      description:
        "Dual 12V/7Ah battery backup with surge protection so sudden power cuts never corrupt your files or damage your PSU.",
      price_inr: 5499,
      compare_at_inr: 6490,
      stock: 15,
      warranty: "2 Years Unit + 1 Year Battery Warranty",
      featured: false,
      specs: {
        Capacity: "1100 VA / 660 W",
        Outlets: "4x India 3-Pin Battery Backup Sockets",
        "Transfer Time": "< 6 ms",
      },
      palette: [[243, 238, 233], [140, 62, 45]] as [[number, number, number], [number, number, number]],
    },
    {
      sku: "LZ-ACC-210",
      slug: "cnc-aluminum-cooling-laptop-stand",
      categorySlug: "monitors-peripherals",
      name: "Dual-Fan CNC Aluminum Laptop Posture & Cooling Stand",
      name_ta: "அலுமினிய லேப்டாப் கூலிங் ஸ்டாண்ட்",
      short_description:
        "6-level height ergonomics with whisper-quiet USB fans lowering laptop CPU temps by up to 8°C.",
      description:
        "Supports 11\" to 17.3\" laptops securely with silicone anti-slip pads and foldable travel sleeve.",
      price_inr: 1899,
      compare_at_inr: 2499,
      stock: 22,
      warranty: "1 Year Lapzone Warranty",
      featured: false,
      specs: {
        Compatibility: '11" – 17.3" Laptops',
        Material: "Anodized Aluminum Alloy",
      },
      palette: [[248, 242, 231], [166, 118, 45]] as [[number, number, number], [number, number, number]],
    },
  ];

  const insertedProducts: { id: string; slug: string; name: string }[] = [];

  for (let i = 0; i < productsSeed.length; i++) {
    const p = productsSeed[i]!;
    const pngBuffer = generateProductPng(p.palette[0], p.palette[1], i);
    const storagePath = `seed/${p.slug}.png`;

    await supabase.storage
      .from("product-images")
      .upload(storagePath, pngBuffer, {
        contentType: "image/png",
        upsert: true,
      });

    const { data: pub } = supabase.storage
      .from("product-images")
      .getPublicUrl(storagePath);

    const { data: prodRow, error: prodErr } = await supabase
      .from("products")
      .upsert(
        {
          category_id: catMap.get(p.categorySlug) ?? null,
          sku: p.sku,
          slug: p.slug,
          name: p.name,
          name_ta: p.name_ta,
          short_description: p.short_description,
          description: p.description,
          price_inr: p.price_inr,
          compare_at_inr: p.compare_at_inr,
          stock: p.stock,
          low_stock_threshold: 5,
          ship_estimate: "Same/Next-day dispatch across Chennai",
          warranty: p.warranty,
          featured: p.featured,
          is_active: true,
          specs: p.specs,
        },
        { onConflict: "slug" }
      )
      .select("id, slug, name")
      .single();

    if (prodErr || !prodRow) throw prodErr;
    insertedProducts.push(prodRow);

    await supabase.from("product_images").delete().eq("product_id", prodRow.id);
    await supabase.from("product_images").insert({
      product_id: prodRow.id,
      url: pub.publicUrl,
      alt_text: p.name,
      sort_order: 0,
      is_primary: true,
    });
  }

  console.log(`Seeded ${insertedProducts.length} Lapzone products with Storage PNG images.`);

  const servicesSeed = [
    {
      name: "Laptop Diagnostic, Thermal Repaste & Speed Tune-Up",
      name_ta: "லேப்டாப் முழு ஆய்வு & தெர்மல் சர்வீஸ்",
      slug: "laptop-diagnostic-thermal-tuneup",
      summary:
        "Fix overheating, fan noise, and sluggish boot speeds with ultrasonic dust cleanup and Arctic thermal paste.",
      description:
        "Comprehensive 15-point hardware & OS health inspection, internal fan/heatsink cleaning, premium thermal compound repasting, and startup optimization.",
      starting_price_inr: 599,
      duration_label: "60–90 mins",
      service_area: "Adyar, Guindy, T. Nagar, Velachery, Mylapore, Anna Nagar, OMR & Greater Chennai",
      included_items: [
        "15-point battery, SSD, RAM & thermal diagnostic report",
        "Internal dust removal & fan lubrication",
        "High-conductivity thermal paste application",
        "30-day service warranty",
      ],
      service_faqs: [
        {
          q: "Will my files or apps be erased during a tune-up?",
          a: "Never. Diagnostic and thermal servicing is 100% non-destructive to your data.",
        },
        {
          q: "Can a technician pick up my laptop?",
          a: "Yes, we offer doorstep inspection or insured pickup & drop across Greater Chennai.",
        },
      ],
      featured: true,
    },
    {
      name: "NVMe SSD & RAM Upgrade with Zero-Loss OS Cloning",
      name_ta: "SSD & RAM மேம்படுத்தல் (தரவு இழப்பின்றி)",
      slug: "ssd-ram-upgrade-migration",
      summary:
        "Make your 3–5 year old laptop or desktop feel brand new with seamless OS and file cloning.",
      description:
        "Our engineers check exact motherboard slot compatibility, install your new NVMe/SATA SSD or DDR4/DDR5 RAM, and clone your existing OS, apps, and documents cleanly.",
      starting_price_inr: 799,
      duration_label: "60–120 mins",
      service_area: "All Greater Chennai pin codes",
      included_items: [
        "Hardware slot & speed compatibility verification",
        "Bit-accurate OS & data migration to new SSD",
        "BIOS/UEFI alignment & TRIM optimization",
        "30-day installation warranty",
      ],
      service_faqs: [
        {
          q: "Does ₹799 include the cost of the SSD or RAM?",
          a: "₹799 covers installation and full OS/data cloning labour. You can buy the SSD/RAM from our catalogue or bring your own.",
        },
      ],
      featured: true,
    },
    {
      name: "Custom Desktop PC Build & Burn-In Testing",
      name_ta: "கஸ்டம் டெஸ்க்டாப் PC உருவாக்கம்",
      slug: "custom-desktop-pc-build",
      summary:
        "End-to-end assembly for gaming, AI/ML, video editing, CAD, or quiet office workstations.",
      description:
        "Tell us your software stack and budget — our staff will recommend optimal parts, assemble with tidy cable management, update BIOS, and run 12-hour stress benchmarks.",
      starting_price_inr: 1499,
      duration_label: "2–4 hours",
      service_area: "Greater Chennai & Pan-India custom builds",
      included_items: [
        "Part-by-part compatibility & bottleneck consultation",
        "Clean assembly, fan curve tuning & cable routing",
        "BIOS update, OS & driver installation",
        "Stress-test temperature & FPS report",
      ],
      service_faqs: [
        {
          q: "Can you source GPUs, CPUs, and cabinets at competitive prices?",
          a: "Yes — we supply complete custom builds with full GST invoices and individual manufacturer warranties.",
        },
      ],
      featured: true,
    },
    {
      name: "Laptop Screen, Hinge, Keyboard & Battery Replacement",
      name_ta: "லேப்டாப் திரை, கீபோர்டு & பேட்டரி மாற்றம்",
      slug: "laptop-screen-keyboard-battery-replacement",
      summary:
        "Genuine OEM-grade FHD/IPS displays, backlit keyboards, hinge fabrication & fresh batteries.",
      description:
        "Fast replacement for cracked screens, flickering hinges, non-working keys, and swollen or weak batteries across all major laptop brands.",
      starting_price_inr: 899,
      duration_label: "60–90 mins",
      service_area: "Greater Chennai",
      included_items: [
        "Exact part-number matching before ordering",
        "ESD-safe panel/keyboard/battery installation",
        "Dead-pixel, backlight & charging calibration test",
      ],
      service_faqs: [
        {
          q: "How long do screen or battery warranties last?",
          a: "Replacement screens and genuine batteries carry 6 to 12 months replacement warranty.",
        },
      ],
      featured: true,
    },
    {
      name: "Motherboard Chip-Level & Liquid-Spill Recovery",
      name_ta: "மதர்போர்டு சிப்-லெவல் பழுதுபார்த்தல்",
      slug: "motherboard-chiplevel-repair",
      summary:
        "No-power, DC jack, display IC, BIOS corruption & coffee/water spill ultrasonic recovery.",
      description:
        "Board-level micro-soldering diagnostics saving you from costly full-motherboard replacements — delivered with transparent estimate approval before any repair.",
      starting_price_inr: 1299,
      duration_label: "24–48 hrs lab turnaround",
      service_area: "Greater Chennai",
      included_items: [
        "Microscope power-rail & short-circuit diagnostics",
        "Ultrasonic PCB corrosion cleaning",
        "No-fix, no-repair-charge policy on approved diagnostics",
      ],
      service_faqs: [
        {
          q: "What should I do immediately after a water spill?",
          a: "Power off immediately, unplug the charger, do NOT turn it back on, and book an urgent pickup.",
        },
      ],
      featured: false,
    },
    {
      name: "Office Workstation Setup, Wi-Fi & Backup Care",
      name_ta: "அலுவலக கணினி & Wi-Fi நெட்வொர்க் அமைப்பு",
      slug: "office-workstation-wifi-setup",
      summary:
        "Multi-desk PC deployment, dual-monitor ergonomics, mesh Wi-Fi & automated NAS/cloud backup.",
      description:
        "End-to-end IT setup for home offices, clinics, and growing teams — keeping hardware fast, backed up, and ready to serve.",
      starting_price_inr: 999,
      duration_label: "90 mins",
      service_area: "Greater Chennai",
      included_items: [
        "Desktop/laptop/dock physical setup & cable tidying",
        "Wi-Fi dead-zone tuning & printer sharing",
        "Automated local/cloud backup scheduling",
      ],
      service_faqs: [
        {
          q: "Do you support AMC contracts for small offices?",
          a: "Yes, request a custom quote on this page for 5 to 50+ systems.",
        },
      ],
      featured: false,
    },
  ];

  const { error: svcErr } = await supabase
    .from("services")
    .upsert(servicesSeed, { onConflict: "slug" });
  if (svcErr) throw svcErr;
  console.log(`Seeded ${servicesSeed.length} Lapzone services.`);

  // Refresh reviews only if empty or old domain
  await supabase.from("reviews").delete().is("user_id", null);
  if (insertedProducts.length >= 2) {
    await supabase.from("reviews").insert([
      {
        product_id: insertedProducts[0]!.id,
        author_name: "Karthikeyan R.",
        rating: 5,
        title: "Zero bloatware and ready out of the box",
        comment:
          "The Lapzone staff recommended the 16GB ProBook instead of overselling a heavier gaming laptop. Battery easily lasts a full Chennai workday.",
        is_verified_purchase: true,
        is_approved: true,
      },
      {
        product_id: insertedProducts[1]!.id,
        author_name: "Divya S.",
        rating: 5,
        title: "Whisper-quiet creator workstation",
        comment:
          "Cable management is super clean and Premiere Pro exports fly. Appreciate the honest parts breakdown and 24-hour stress test report.",
        is_verified_purchase: true,
        is_approved: true,
      },
    ]);
    console.log("Seeded Lapzone product reviews.");
  }

  // Refresh seeded testimonials
  await supabase.from("feedback").delete().is("user_id", null);
  await supabase.from("feedback").insert([
    {
      author_name: "Arjun Balasubramanian",
      author_city: "Adyar, Chennai",
      rating: 5,
      topic: "service",
      comments:
        "Upgraded my 4-year-old laptop with a 1TB NVMe SSD and thermal repaste at Lapzone. Zero data loss and boots in 9 seconds — truly 'We’re Ready to Serve.'",
      status: "approved",
    },
    {
      author_name: "Priyadharshini M.",
      author_city: "Velachery, Chennai",
      rating: 5,
      topic: "product",
      comments:
        "Bought our studio's Ryzen 7 creator desktop and QHD monitors here. Knowledgeable team who educated us on every spec without pushing unnecessary cost.",
      status: "approved",
    },
    {
      author_name: "Suresh Venkataraman",
      author_city: "T. Nagar, Chennai",
      rating: 5,
      topic: "general",
      comments:
        "Best quality repair at lower cost than brand service centers. Saved my spill-damaged laptop motherboard within 36 hours.",
      status: "approved",
    },
  ]);
  console.log("Seeded approved Lapzone testimonials.");

  // Refresh FAQs
  await supabase.from("faqs").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  await supabase.from("faqs").insert([
    {
      category: "sales",
      question: "Do you help choose the right desktop or laptop for my budget and software?",
      question_ta: "என் தேவைக்கும் பட்ஜெட்டுக்கும் ஏற்ற கணினியைத் தேர்வு செய்ய உதவுவீர்களா?",
      answer:
        "Yes! Our friendly, knowledgeable staff helps educate and match you with the exact CPU, RAM, and GPU specs you need — without upselling.",
      answer_ta:
        "ஆம்! உங்கள் வேலைக்கும் பட்ஜெட்டுக்கும் ஏற்ற சரியான கணினியைத் தேர்வு செய்ய எங்கள் குழு உதவும்.",
      sort_order: 1,
    },
    {
      category: "service",
      question: "How long do laptop repairs, SSD upgrades, or thermal servicing take?",
      question_ta: "லேப்டாப் பழுது மற்றும் SSD மேம்படுத்தலுக்கு எவ்வளவு நேரம் ஆகும்?",
      answer:
        "Routine diagnostics, thermal tune-ups, and SSD/RAM upgrades are typically completed same-day (60–120 minutes). Chip-level board repairs take 24–48 hours after quote approval.",
      answer_ta:
        "சாதாரண பழுது மற்றும் SSD/RAM மேம்படுத்தல்கள் அதே நாளில் (60–120 நிமிடங்களில்) முடிக்கப்படும்.",
      sort_order: 2,
    },
    {
      category: "warranty",
      question: "What warranty covers new systems and repair services?",
      question_ta: "புதிய கணினிகள் மற்றும் பழுது சேவைகளுக்கு என்ன உத்தரவாதம் உண்டு?",
      answer:
        "All new laptops, desktops, and components carry official manufacturer GST warranties, and every Lapzone repair carries a 30-day workmanship guarantee.",
      answer_ta:
        "அனைத்து புதிய பொருட்களுக்கும் உற்பத்தியாளர் உத்தரவாதமும், பழுது சேவைகளுக்கு 30 நாள் உத்தரவாதமும் உண்டு.",
      sort_order: 3,
    },
    {
      category: "support",
      question: "How do I track an existing support ticket or service booking?",
      question_ta: "எனது டிக்கெட் அல்லது முன்பதிவை எவ்வாறு கண்காணிப்பது?",
      answer:
        "Enter your HC-XXXXX ticket reference and email below to view real-time status and technician replies, or sign in to My Account.",
      answer_ta:
        "கீழே உங்கள் HC-XXXXX எண் மற்றும் மின்னஞ்சலை உள்ளிட்டு டிக்கெட் நிலையை உடனே பார்க்கலாம்.",
      sort_order: 4,
    },
    {
      category: "stock",
      question: "How do back-in-stock alerts work?",
      question_ta: "கையிருப்பு வந்தால் அறிவிப்பு எப்படி செயல்படுகிறது?",
      answer:
        "Click 'Notify me' on any out-of-stock laptop, router, or component and enter your email. We automatically send an alert as soon as stock arrives.",
      answer_ta:
        "கையிருப்பில் இல்லாத பொருளில் 'அறிவிக்கவும்' என்பதை அழுத்தி மின்னஞ்சலை உள்ளிடவும்.",
      sort_order: 5,
    },
  ]);
  console.log("Seeded bilingual Lapzone FAQs.");
  console.log("Seed completed successfully!");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
