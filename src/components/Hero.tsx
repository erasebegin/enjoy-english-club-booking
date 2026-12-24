import heroLesson from "../assets/hero-lesson.jpg";
import { BookingButton } from "./BookingButton";

export function Hero() {
  return (
    <div class="wrap hero">
      <div class="hero-copy">
        <div class="label">专为儿童打造的英语课程</div>
        <h1>
          <span class="hero-line">让孩子爱上</span>
          <span class="hero-line">
            <span class="hero-accent-wrap">
              <span class="hero-accent">开口说英语。</span>
              <svg
                class="hero-underline"
                viewBox="0 0 450 22"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M2 19Q170 -11 448 12Q191 3 2 22" fill="currentColor" />
              </svg>
            </span>
          </span>
        </h1>
        <p class="intro">
          通过生动的绘本故事、趣味游戏和真实对话，帮助孩子在熟悉的情境中自然积累表达，
          <span class="no-break">一步步</span>建立<span class="no-break">开口说英语</span>的自信。
        </p>
        <div class="actions">
          <BookingButton />
          <a class="secondary" href="#classes" target="_self">
            探索课程
          </a>
        </div>
      </div>

      <div class="photo">
        <img
          src={heroLesson}
          width="1402"
          height="1122"
          alt="一位小女孩和老师一起读英文绘本，开心地练习英语对话"
        />

        <svg class="bubble" viewBox="0 0 160 112" aria-hidden="true">
          <path
            fill="#FFFFFF"
            d="M8 45C8 -9 150 -14 152 43Q155 73 119 85L126 106 93 90C50 97 6 81 8 45Z"
          />
          <text class="bubble-text" x="80" y="58" text-anchor="middle">
            你好！
          </text>
        </svg>

        <svg class="rays" viewBox="0 0 80 80" aria-hidden="true">
          <path
            d="M9 39L18 6M31 50L57 19M44 69L75 58"
            stroke="#D5A039"
            stroke-width="6"
            stroke-linecap="round"
          />
        </svg>

        <svg class="stars" viewBox="0 0 100 110" aria-hidden="true">
          <path
            fill="#f3c04e"
            stroke="#fffcf5"
            stroke-width="4"
            d="M41 8Q44 48 78 52Q45 56 41 98Q36 56 3 52Q37 48 41 8Z"
          />
          <path
            fill="#ffde80"
            d="M81 0Q83 20 100 22Q83 24 81 44Q79 24 62 22Q79 20 81 0"
          />
        </svg>
      </div>
    </div>
  );
}
