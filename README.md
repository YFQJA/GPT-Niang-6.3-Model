# GPT娘6.3模型

[在线查看](https://yfqja.github.io/GPT-Niang-6.3-Model/)　·　[下载离线网页、模型和源码](https://github.com/YFQJA/GPT-Niang-6.3-Model/archive/refs/heads/main.zip)　·　[单独下载 GLB](https://yfqja.github.io/GPT-Niang-6.3-Model/model/GPT-Niang-6.3.glb)

**下载 ZIP 并完整解压，双击 `index.html`。** 保持文件夹结构不变。使用支持 WebGL 2 和 gzip 解压的新版 Chrome、Edge 或 Firefox。查看模型无需联网、安装软件包或启动本地服务器。

![白龙姬的正面、侧面与背面](docs/turnaround.png)

## 查看模型

拖动旋转，滚轮缩放，右键拖动平移。触屏支持单指旋转和双指缩放。相机按钮可保存当前视角的透明 PNG。下载箭头可保存独立 GLB。

| 按键 | 功能 |
| --- | --- |
| 1 到 8 | 依次切换正面、侧面、背面、面部、衣饰、龙鳞、手部和尾根 |
| P、J | 侧脸、后发 |
| 9、0 | 单独查看双腿、鞋履 |
| H | 在腿脚近景切换服装遮挡，其他视角显示或隐藏后发 |
| C、B、F | 三视图对照、切换背景、全屏 |
| 空格、R | 旋转或暂停、返回全身 |

## 直接编辑

`model/GPT-Niang-6.3.glb` 是完整的二进制 glTF 2.0 文件，可在 Blender 中通过「文件 → 导入 → glTF 2.0」载入。模型保留 28 个部件、17 种材质、顶点色、法线与发束 UV。颜色与环境遮蔽保存在顶点色中，导入后请启用材质预览。查看器的卡通着色、轮廓和发丝反光由 `viewer/render.js` 实现。

模型高约 1.78 米，含双角和高跟鞋。共 1,854,291 个顶点，3,392,678 个三角面。它是静态展示模型，未绑定骨骼或表情。服装和配饰有独立叠层，鞋内脚趾为整体前掌造型。

## 在项目中调用

**直接打开本地网页**时，将以下脚本放入与 `index.html` 同目录的 HTML，在已有 Three.js 场景中调用。模型以米为单位返回，未应用查看器的相机缩放。

```html
<script src="./offline/gpt-niang.js"></script>
<script>
  async function addCharacter(scene) {
    const character = await GPTNiang.load();
    scene.add(character);
    return character;
  }
</script>
```

离线脚本也提供 `GPTNiang.THREE` 和返回 GLB ArrayBuffer 的 `await GPTNiang.bytes()`。请将 `offline/gpt-niang.js` 与 `offline/model.js` 放在同一文件夹。

**HTTP 或 HTTPS 项目**可引用模块入口。将 `model/` 和 `viewer/` 一起复制到项目中，或用项目自己的 GLTFLoader 直接读取 GLB。

```js
import { loadGPTNiang } from './model/index.js';

const character = await loadGPTNiang();
character.position.set(0, 0, 0);
scene.add(character);
```

## 修改后重建

模型构建使用 Node.js 和随包提供的 Three.js r180。在根目录执行以下命令即可离线修改和验证模型。

| 命令 | 作用 |
| --- | --- |
| `node scripts/example.mjs` | 用独立脚本读取 GLB，显示模型高度和部件名称 |
| `npm run check` | 校验顶点、索引、法线、手部闭合、鞋底高度、发束 UV 和离线缓存 |
| `npm run build` | 根据 `src/` 重建 GLB，计算 144 个方向的遮蔽，校验并更新离线缓存 |
| `npm run cache` | 从现有 GLB 重新生成离线缓存，适合在 Blender 中编辑后使用 |

**重建会覆盖同名 GLB。** 若使用 Blender 编辑，请另存原件，保留部件和材质名称、顶点色、比例及层级。用新文件替换 `model/GPT-Niang-6.3.glb` 后只运行 `npm run cache`。外部编辑器对拓扑或层级的改动可能不满足原模型专用的检查条件。

`src/head.mjs` 和 `hair.mjs` 定义面部与发束，`body.mjs`、`hands.mjs`、`legs.mjs` 定义身体，`silk.mjs` 和 `jewels.mjs` 定义服装与饰品，`dragon.mjs` 定义双翼与尾部。`viewer/viewer.js` 与 `viewer/viewer.css` 可直接编辑。修改着色器、加载器或浏览器 API 后，首次使用 `npm ci` 安装 esbuild，再运行 `npm run bundle` 刷新浏览器脚本。

Three.js 及其加载器随包提供，许可见 [viewer/lib/LICENSE](viewer/lib/LICENSE)。
