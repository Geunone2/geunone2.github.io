import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/**
 * GitHub Pages는 `/portfolio/cavac` 같은 주소를 파일로 찾지 못하면 404.html을 보여 준다.
 * 빌드한 index.html을 404.html로도 내보내서, 주소로 바로 들어와도 앱이 열리고 라우터가 화면을 고르게 한다.
 */
function spaFallback(): Plugin {
  return {
    name: "spa-fallback",
    apply: "build",
    enforce: "post",
    generateBundle(_options, bundle) {
      const index = bundle["index.html"];
      if (index?.type === "asset") {
        this.emitFile({ type: "asset", fileName: "404.html", source: index.source });
      }
    },
  };
}

export default defineConfig({
  base: "/",
  plugins: [react(), spaFallback()],
});
