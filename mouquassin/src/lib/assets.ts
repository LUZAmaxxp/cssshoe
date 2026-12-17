/**
 * Central registry of shared image/video assets (Cloudinary URLs).
 * Never hardcode these URLs in components — import from here.
 */
export const assets = {
  logo: "https://res.cloudinary.com/dzrsbjdma/image/upload/v1784804013/lyzane/logo1v1.png",
  logoSquare: "https://res.cloudinary.com/dzrsbjdma/image/upload/v1784804012/lyzane/logo.jpg",
  wordmark: "https://res.cloudinary.com/dzrsbjdma/image/upload/v1784804014/lyzane/title-nobg.png",
  heroVideo: "https://res.cloudinary.com/dzrsbjdma/video/upload/v1784844238/lyzane/hero-video.mp4",
  craftVideo: "https://res.cloudinary.com/dzrsbjdma/video/upload/craft-video.mp4",
  firstSlide: "https://res.cloudinary.com/dzrsbjdma/image/upload/v1784803992/lyzane/first.png",
  shoeArt: "https://res.cloudinary.com/dzrsbjdma/image/upload/v1784913479/lyzane/shoeart-no-bg.png",
  brandGrid: [
    "https://res.cloudinary.com/dzrsbjdma/image/upload/v1784803996/lyzane/grid1.png",
    "https://res.cloudinary.com/dzrsbjdma/image/upload/v1784804001/lyzane/grid2.png",
    "https://res.cloudinary.com/dzrsbjdma/image/upload/v1784804006/lyzane/grid3.png",
    "https://res.cloudinary.com/dzrsbjdma/image/upload/v1784804010/lyzane/grid4.png"
  ],
} as const;
