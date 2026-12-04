import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const groups = {
  family: { version: 1, guests: ["Như Như", "bé Nhi", "Hùng Long"] },
  rg: {
    version: 2,
    guests: [["Đạt Nguyễn & Linh", "Dat.jpg"], ["Tú Anh", "TuAnh.jpg"], "Mẫn Mẫn", "Duy Thức"],
  },
  sal: { version: 2, guests: ["Anh Phát", "anh Thái", "bạn Bkue"] },
  hcmus: { version: 2, guests: ["Huy Trần", "Phúc Thành"] },
  nab: {
    version: 3,
    guests: [
      ["Lý Ngọc Hân", "HanLy.jpg"],
      ["Duy Huỳnh", "DuyHuynh.jpg"],
      ["Vy Tran", "VyTran.jpg"],
      ["Khang Pham", "KhangPham.jpg"],
      ["Charlie em", "Charlie.jpg"],
      ["Nancy", "Nancy.jpg"],
      ["em Hân", "HanHan.jpg"],
      ["em Tri", "TriBui.jpg"],
      ["em Wren", "Wren.jpg"],
      "anh Quân Lê", "em Brian", "em Kudo", "em Marco", "em Khoa", "Minh Anh",
    ],
  },
};

const root = new URL("../", import.meta.url);
const output = new URL("dist/", root);
const template = readFileSync(new URL("index.html", root), "utf8");
const escapeHtml = value => value.replace(/[&"<>]/g, character => ({
  "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;",
})[character]);

function write(path, content) {
  mkdirSync(new URL(".", new URL(path, output)), { recursive: true });
  writeFileSync(new URL(path, output), content);
}

function copy(path) {
  mkdirSync(new URL(".", new URL(path, output)), { recursive: true });
  copyFileSync(new URL(path, root), new URL(path, output));
}

const paths = new Set();
write("index.html", template);
for (const file of [
  "app.js", "campus-map.js", "styles.css", "assets/quang-minh.jpg",
  "assets/hcmus-3d-campus-map.png", "assets/lhp-to-hcmus-3d-route-v2.png",
  "assets/lhp-to-hcmus-verified-route-v3.png",
]) copy(file);

for (const [group, { version, guests }] of Object.entries(groups)) {
  for (const entry of guests) {
    const [name, photo] = typeof entry === "string" ? [entry] : entry;
    const slug = name.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
      .replaceAll("đ", "d").replaceAll("&", " va ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const path = group + "/" + slug + "/";
    if (!slug || paths.has(path)) throw new Error("Invalid or duplicate invitation path: " + path);
    paths.add(path);

    const safeName = escapeHtml(name);
    let page = template
      .replace('<html lang="vi">', '<html lang="vi" data-invite-version="' + version + '" data-invite-guest="' + safeName + '">')
      .replace("<head>", '<head>\n    <base href="../../" />')
      .replace("data-guest>bạn", "data-guest>" + safeName);
    if (version === 3) {
      page = page.replace(/<head>[\s\S]*?<\/head>/, head => head.replaceAll("Quang Minh", "Minh.Nguyen15"));
    }
    if (photo) {
      const src = "assets/" + group + "/" + photo;
      const image = readFileSync(new URL(src, root));
      const revision = createHash("sha256").update(image).digest("hex").slice(0, 12);
      write(src, image);
      page = page
        .replace('class="closing reveal"', 'class="closing closing-with-guest-photo reveal"')
        .replace(/<!-- portrait:start -->[\s\S]*?<!-- portrait:end -->/, [
          '<figure class="closing-guest-photo">',
          '            <figcaption>P.S.</figcaption>',
          '            <img src="' + src + '?v=' + revision + '" alt="Ảnh đính kèm thiệp mời dành cho ' + safeName + '" loading="lazy" decoding="async" />',
          '          </figure>',
        ].join("\n"));
    }
    write(path + "index.html", page);
    console.log("/" + path + " · " + name);
  }
}
console.log("Built " + paths.size + " invitations in " + fileURLToPath(output));
