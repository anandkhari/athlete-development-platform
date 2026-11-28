/**
 * Generates a crisp 1080x1920 (9:16) WhatsApp Status & Instagram Story Poster PNG
 * for a student athlete's passport, branded with Little India Public School admissions info.
 */

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export async function generateAndShareStoryPoster(data) {
  if (!data?.athlete) return;

  const { athlete, physical, performance } = data;
  const W = 1080;
  const H = 1920;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // 1. Deep Navy-to-Emerald Background Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, "#031926");
  bgGrad.addColorStop(0.52, "#052634");
  bgGrad.addColorStop(1, "#073d40");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Emerald Stadium Glow behind Portrait
  const glow = ctx.createRadialGradient(W * 0.5, 650, 40, W * 0.5, 650, 440);
  glow.addColorStop(0, "rgba(16, 185, 129, 0.42)");
  glow.addColorStop(0.6, "rgba(5, 178, 146, 0.14)");
  glow.addColorStop(1, "rgba(5, 178, 146, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 160, W, 980);

  // Subtle top-right gold geometric accent triangle
  ctx.fillStyle = "#f1b719";
  ctx.beginPath();
  ctx.moveTo(W, 0);
  ctx.lineTo(W - 140, 0);
  ctx.lineTo(W, 140);
  ctx.closePath();
  ctx.fill();

  // 3. Top Header Branding
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 40px Inter, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("LIPS SPORTS ACADEMY", 72, 118);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 24px Poppins, system-ui, sans-serif";
  ctx.fillText(athlete.institution_name || "Little India Public School", 72, 156);

  // Official Passport Pill
  drawRoundedRect(ctx, 72, 194, 340, 52, 26);
  ctx.fillStyle = "rgba(16, 185, 129, 0.18)";
  ctx.fill();
  ctx.strokeStyle = "rgba(16, 185, 129, 0.65)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#10b981";
  ctx.beginPath();
  ctx.arc(106, 220, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 22px Inter, system-ui, sans-serif";
  ctx.fillText("ATHLETE PASSPORT", 130, 228);

  // Optional OVR Gold Crest on Top Right
  if (performance?.overall_rating !== null && performance?.overall_rating !== undefined) {
    drawRoundedRect(ctx, W - 242, 176, 170, 170, 32);
    const goldGrad = ctx.createLinearGradient(W - 242, 176, W - 72, 346);
    goldGrad.addColorStop(0, "#fae18c");
    goldGrad.addColorStop(0.55, "#eab308");
    goldGrad.addColorStop(1, "#b07c18");
    ctx.fillStyle = goldGrad;
    ctx.fill();

    ctx.fillStyle = "#171206";
    ctx.textAlign = "center";
    ctx.font = "900 76px Inter, system-ui, sans-serif";
    ctx.fillText(String(performance.overall_rating), W - 157, 272);
    ctx.font = "800 24px Inter, system-ui, sans-serif";
    ctx.fillText("OVR", W - 157, 314);
    ctx.textAlign = "left";
  }

  // 4. Center Athlete Cutout Portrait
  const portraitImg = await loadImage(athlete.photo_url);
  if (portraitImg) {
    const maxW = 580;
    const maxH = 620;
    const scale = Math.min(maxW / portraitImg.width, maxH / portraitImg.height);
    const drawW = portraitImg.width * scale;
    const drawH = portraitImg.height * scale;
    const drawX = (W - drawW) / 2;
    const drawY = 340 + (maxH - drawH);
    ctx.drawImage(portraitImg, drawX, drawY, drawW, drawH);
  } else {
    // Fallback Monogram Circle
    ctx.fillStyle = "rgba(16, 185, 129, 0.2)";
    ctx.beginPath();
    ctx.arc(W / 2, 640, 170, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(16, 185, 129, 0.6)";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = "#34d399";
    ctx.textAlign = "center";
    ctx.font = "900 150px Inter, system-ui, sans-serif";
    ctx.fillText((athlete.name || "A").charAt(0).toUpperCase(), W / 2, 695);
    ctx.textAlign = "left";
  }

  // 5. Athlete Name & Pills
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  const nameText = athlete.name || "Student Athlete";
  ctx.font = nameText.length > 18 ? "900 58px Inter, system-ui, sans-serif" : "900 74px Inter, system-ui, sans-serif";
  ctx.fillText(nameText, W / 2, 1050);

  // Sport · Position · Age Category Subline
  const subParts = [athlete.sport_label, athlete.position, athlete.age_category].filter(Boolean);
  ctx.fillStyle = "#34d399";
  ctx.font = "800 30px Inter, system-ui, sans-serif";
  ctx.fillText(subParts.join("  •  "), W / 2, 1106);

  // 6. Floating White 4-Column Bio Card
  const cardX = 64;
  const cardY = 1160;
  const cardW = W - 128;
  const cardH = 175;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  const bioItems = [
    {
      val: athlete.age_years !== null ? `${athlete.age_years} yrs` : "—",
      lbl: `Age (${athlete.age_category})`,
    },
    {
      val: physical?.height_cm !== null && physical?.height_cm !== undefined ? `${physical.height_cm} cm` : "—",
      lbl: "Height",
    },
    {
      val: physical?.weight_kg !== null && physical?.weight_kg !== undefined ? `${physical.weight_kg} kg` : "—",
      lbl: "Weight",
    },
    {
      val: physical?.bmi !== null && physical?.bmi !== undefined ? String(physical.bmi) : "—",
      lbl: "BMI",
    },
  ];

  const colW = cardW / 4;
  bioItems.forEach((item, idx) => {
    const cx = cardX + colW * idx + colW / 2;
    if (idx > 0) {
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cardX + colW * idx, cardY + 34);
      ctx.lineTo(cardX + colW * idx, cardY + cardH - 34);
      ctx.stroke();
    }
    ctx.fillStyle = "#061523";
    ctx.font = "900 42px Inter, system-ui, sans-serif";
    ctx.fillText(item.val, cx, cardY + 88);

    ctx.fillStyle = "#64748b";
    ctx.font = "600 22px Poppins, system-ui, sans-serif";
    ctx.fillText(item.lbl, cx, cardY + 132);
  });

  // 7. 6-Pillar Strip (if rated) OR Academy Highlights
  const stripY = 1380;
  if (performance?.has_ratings && Array.isArray(performance.pillars)) {
    drawRoundedRect(ctx, cardX, stripY, cardW, 180, 30);
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 2;
    ctx.stroke();

    const pCol = cardW / 6;
    performance.pillars.forEach((p, idx) => {
      const cx = cardX + pCol * idx + pCol / 2;
      ctx.fillStyle = "#34d399";
      ctx.font = "800 24px Inter, system-ui, sans-serif";
      ctx.fillText(p.code, cx, stripY + 64);

      ctx.fillStyle = "#ffffff";
      ctx.font = "900 48px Inter, system-ui, sans-serif";
      ctx.fillText(p.value !== null && p.value !== undefined ? String(p.value) : "—", cx, stripY + 128);
    });
  } else {
    drawRoundedRect(ctx, cardX, stripY, cardW, 160, 30);
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 30px Inter, system-ui, sans-serif";
    ctx.fillText("WORLD-CLASS SPORTS FACILITIES", W / 2, stripY + 68);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 24px Poppins, system-ui, sans-serif";
    ctx.fillText("25m Swimming Pool  •  Football Turf  •  Badminton  •  Kho Kho", W / 2, stripY + 116);
  }

  // 8. Branded Admissions Footer Card (The Viral Growth Hook!)
  const footY = 1620;
  drawRoundedRect(ctx, cardX, footY, cardW, 224, 34);
  ctx.fillStyle = "#05b292";
  ctx.fill();

  ctx.fillStyle = "#061523";
  ctx.font = "900 36px Inter, system-ui, sans-serif";
  ctx.fillText("WHERE YOUNG TALENT IS SEEN", W / 2, footY + 74);

  ctx.font = "700 26px Poppins, system-ui, sans-serif";
  ctx.fillText("25m Pool  •  Football Turf  •  Badminton  •  Kho Kho", W / 2, footY + 126);

  ctx.font = "900 30px Inter, system-ui, sans-serif";
  ctx.fillText("LIPS Sports Academy  ·  Little India Public School", W / 2, footY + 182);

  // Convert to PNG blob & share or download
  const safeName = (athlete.name || "athlete").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
  const fileName = `${safeName}-LIPS-Passport-Story.png`;

  return new Promise((resolve) => {
    canvas.toBlob(async (blob) => {
      if (!blob) {
        resolve("failed");
        return;
      }

      // Try native mobile file share first (opens WhatsApp Status / Instagram Stories directly!)
      try {
        const file = new File([blob], fileName, { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `${athlete.name} — LIPS Athlete Passport`,
            text: `Check out ${athlete.name}'s Official Athlete Passport at Little India Public School Sports Academy!`,
          });
          resolve("shared");
          return;
        }
      } catch {
        // Fall back to direct download if user cancels or browser blocks file share
      }

      // Direct PNG download
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
      resolve("downloaded");
    }, "image/png");
  });
}
