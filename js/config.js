/* Single source of truth. Leave date/time/mapUrl as "" until known — those fields are hidden automatically. */
window.WEDDING_CONFIG = {
  couple: { bride: "Shefali Anjar", groom: "Krushaal Ghaghda", short: "Shefali & Krushaal",
    brideParents: "Kavita Anjar & Pradeep Anjar", groomParents: "Harsha Ghaghda & Mahendra Ghaghda",
    families: "The Anjar & Ghaghda Families" },
  hashtag: "#ShefuFoundHerKrush",
  weddingDate: "",                       // e.g. "2027-02-14T18:00" (local time). Empty hides date + countdown.
  heroVenueLine: "Parijat Banquet Hall · Sayaji · Phoenix",
  events: [
    { id: "engagement", name: "Engagement", tagline: "A Promise of Forever", venue: "Parijat Banquet Hall", dress: "",
      desc: "A beautiful promise marking the beginning of our forever.", date: "", time: "", durationHours: 3, mapUrl: "" },
    { id: "mandap", name: "Mandap", tagline: "Blessed Beginnings", venue: "Parijat Banquet Hall", dress: "",
      desc: "A sacred beginning surrounded by traditions, blessings, and love.", date: "", time: "", durationHours: 3, mapUrl: "" },
    { id: "haldi", name: "Haldi", tagline: "A Splash of Sunshine", venue: "Parijat Banquet Hall", dress: "Yellow",
      desc: "A joyful celebration filled with sunshine, laughter, and love.", date: "", time: "", durationHours: 3, mapUrl: "" },
    { id: "sangeet", name: "Sangeet", tagline: "A Night to Remember", venue: "Sayaji", dress: "Black / Blue / Dark Shades",
      desc: "An unforgettable evening of music, dancing, and celebration.", date: "", time: "", durationHours: 4, mapUrl: "" },
    { id: "wedding", name: "Wedding", tagline: "Two Hearts, One Forever", venue: "Phoenix", dress: "Olive Green, Off White, Light Pink or Light Colours",
      desc: "Two hearts, one promise, and a lifetime of togetherness.", date: "", time: "", durationHours: 4, mapUrl: "" }
  ],
  dress: {
    Haldi: [["Yellow", "#F4D03F"], ["Pastel Yellow", "#F8DE7E"], ["Soft Yellow", "#FFF0A6"]],
    Sangeet: [["Black", "#171717"], ["Midnight Blue", "#192D50"], ["Dark Blue", "#34445D"], ["Dark Charcoal", "#35303E"]],
    Wedding: [["Olive Green", "#808C65"], ["Off White", "#FAF7ED"], ["Light Pink", "#E9BFC7"], ["Soft Neutral", "#E4DCD1"]]
  },
  music: { src: "assets/audio/wedding-music.mp3", volume: 0.5, fadeMs: 1600 },
  petals: { count: 520, brushRadius: 46, revealThreshold: 0.7, lowEndScale: 0.65, floating: 10, floatingAfterReveal: 26 }
};
