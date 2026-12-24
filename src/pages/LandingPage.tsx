import { AccordionSection } from "../components/AccordionSection";
import { Benefits } from "../components/Benefits";
import { EndCta } from "../components/EndCta";
import { Header } from "../components/Header";
import { Hero } from "../components/Hero";
import { SiteFooter } from "../components/SiteFooter";
import { classItems, faqItems } from "../content";
import { usePageMeta } from "../lib/usePageMeta";

const PAGE_TITLE = "Enjoy English Club｜儿童英语课程";
const PAGE_DESCRIPTION =
  "Enjoy English Club（樱教爱教育）专为儿童设计英语课程，通过绘本故事、趣味游戏和真实对话，让孩子自信开口说英语。";

export function LandingPage() {
  usePageMeta(PAGE_TITLE, PAGE_DESCRIPTION);

  return (
    <>
      <a class="skip-link" href="#main" target="_self">
        跳到主要内容
      </a>
      <Header />
      <main id="main">
        <Hero />
        <Benefits />
        <AccordionSection
          id="classes"
          label="我们的课程"
          title="课堂里有什么？"
          items={classItems}
          openFirst
        />
        <AccordionSection
          id="faq"
          label="常见问题"
          title="家长常问的问题"
          items={faqItems}
        />
        <EndCta />
      </main>
      <SiteFooter />
    </>
  );
}
