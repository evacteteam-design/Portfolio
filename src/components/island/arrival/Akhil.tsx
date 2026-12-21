// Poseable artwork in local coordinates. Joint anchors are in pose.ts.
export function Akhil() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 220 310"
      fill="none"
      stroke="#341a1a"
      strokeWidth="3.2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <linearGradient id="sunny" x1=".25" y1="0" x2=".86" y2=".78">
          <stop stopColor="#ffdc4b" />
          <stop offset=".58" stopColor="#ffba0c" />
          <stop offset="1" stopColor="#ed8801" />
        </linearGradient>
        <linearGradient id="skin" x1=".1" y1=".3" x2=".84" y2=".72">
          <stop stopColor="#ffb457" />
          <stop offset="1" stopColor="#e97a31" />
        </linearGradient>
        <linearGradient id="spikes" x1=".36" y1=".1" x2=".65" y2=".72">
          <stop stopColor="#4b3537" />
          <stop offset=".56" stopColor="#2c2024" />
          <stop offset="1" stopColor="#19161e" />
        </linearGradient>
      </defs>
      <Away />
      <g data-joint="front">
        {/* Sneakers and rolled cuffs stay planted while the upper body turns. */}
        <g data-joint="still" stroke="#25202b">
          <path fill="#fff9e8" d="M83 259q-2 8-21 13-9 4-5 15 3 6 26 3l27-6q5-7-2-25Z" />
          <path fill="#dbcfd0" strokeWidth="2.2" d="M56 282q16 5 55-5v7q-42 13-53 5Z" />
          <path stroke="#ad9490" strokeWidth="3" d="M78 267l8 4m-15 0 8 4" />
          <path fill="#fffaf2" d="M139 266q-14 29 1 32 17 5 33-2 6-9-4-20l-8-13Z" />
          <path fill="#dacbd0" strokeWidth="2.2" d="M133 288q15 5 41-1v9q-24 8-39 0Z" />
          <path stroke="#c8ae9c" strokeWidth="3" d="M142 275h16m-18 5h16" />
          <path fill="#263450" d="M82 189q-8 20-3 37l2 38q13 7 28-1l6-37 19 44q16 6 34-3l-12-67Z" />
          <path
            fill="#151f37"
            stroke="none"
            d="M81 211l21 6-4 49 11-3 6-37 19 44 9 1-13-40 20 17-19-28 25-3-3-15-72-6Z"
          />
          <path
            fill="#425272"
            strokeWidth="2.5"
            d="M79 255q15 5 32-1v10q-17 6-31 1ZM132 261q17 6 34-2l3 9q-17 9-34 3Z"
          />
          <path stroke="#566480" strokeWidth="2.5" d="M86 224v18m60-12 8 21" />
        </g>
        <g data-joint="stride" opacity="0" stroke="#25202b">
          {[0, 1].map((i) => (
            <g key={i} data-joint={"leg" + i}>
              <path d="M-18 0L17 0 14 66Q0 72-16 66Z" fill={i ? "#293b58" : "#19263d"} />
              <path fill="#fff8e8" d="M-16 64q-1 8-18 12-12 4-10 16 14 5 58-1l-1-27Z" />
              <path stroke="#afa9a5" d="M-42 87h53m-36-13 6 4m0-9 7 5" />
              <path fill="#425476" d="M-18 58Q0 62 16 58V69Q0 72-18 69Z" />
            </g>
          ))}
        </g>
        <g data-joint="spine">
          <g data-joint="shoulder">
            <path fill="url(#sunny)" d="M101 144q-19 3-50-17l-4-17 17-10q19 17 37 19Z" />
            <path fill="#ffd952" stroke="none" d="M89 121q-13-3-25-16l-6 6q17 12 31 10" />
            <g data-joint="elbow">
              <path fill="#ffb61a" d="M49 124q-9-9-15-27l22-12q7 10 14 20" />
              <g data-joint="palm">
                <path
                  fill="url(#skin)"
                  d="M36 99Q22 92 19 79q-4-16 1-17 4-2 9 9l-4-15q-1-8 5-7 4 0 10 17l-1-16q1-7 6-4 4 2 5 21l3-11q2-7 7-3 3 5-2 25 10-12 14-6 3 5-8 15L52 97Z"
                />
                <path stroke="#ab4e25" strokeWidth="2" d="M57 76q-13-1-16 10" />
              </g>
              <g data-joint="relaxed">
                <path fill="url(#skin)" d="M36 98q-11-9-9-18 1-6 11-10t12 4q7 0 7 9l-5 9Z" />
                <path stroke="#ab4e25" strokeWidth="2" d="M48 81q2-6 5-6" />
              </g>
              <path fill="#ffcf34" d="M31 96l24-12 6 10-25 13Z" />
              <path stroke="#ffde73" strokeWidth="3.5" d="M42 109l7 10" />
            </g>
          </g>
          <path fill="#d96e00" d="M116 131q40-33 55 2 4 14-13 31Z" />
          <path fill="url(#skin)" d="M101 105l1 28 9 14 24-22v-21" />
          <path fill="url(#sunny)" d="M91 113Q75 123 77 151l-2 39q23 16 82 6l-2-57q0-17-19-23l-25 21Z" />
          <path fill="#e58709" strokeWidth="2.6" d="M76 187q29 12 80 5l1 12q-43 10-82-5Z" />
          <path
            fill="#ffb815"
            stroke="#b76917"
            strokeWidth="2.5"
            d="M94 164q-1 9-8 15l1 6q23 6 45 2v-6l-9-15Z"
          />
          <g data-joint="arm">
            <path fill="url(#skin)" d="M148 183q-7 6-8 15 2 5 6-1 4 19 18 10 7-7 6-23Z" />
            <path fill="url(#sunny)" d="M149 125q29 8 24 55l-26-2q-5-8-3-18l-6-14" />
            <path fill="#f6a316" d="M146 175l27 3-2 12-26-3Z" />
            <path d="M147 157l5 8m-7-1 7 5" stroke="#c5720b" strokeWidth="2" />
          </g>
          <path fill="#ffca26" strokeWidth="2.7" d="M85 114l26 23 33-25 13 1q-2 15-46 31-22-8-30-27Z" />
          <path d="M94 137l-3 22m32-18 1 23" stroke="#c3740b" strokeWidth="6" />
          <path d="M93 137l-3 21m32-18 1 23" stroke="#fff8d6" strokeWidth="4.5" />
          <g data-joint="head">
            <path
              fill="url(#spikes)"
              stroke="#1e141c"
              d="M68 69L55 51l9-6-17-19 30 4-9-19 34 6-1-18 24 14L153-5l-2 17 26-8-4 14 21-2-8 17 17 3-12 14 7 13-10 22-6 11-19 10L95 91Z"
            />
            <path
              fill="url(#skin)"
              d="M74 52Q79 30 113 32l50 6 10 49q16-13 21 2 5 18-20 20-20 26-73 11Q64 112 70 85Z"
            />
            <path
              stroke="none"
              fill="#b34a24"
              opacity=".52"
              d="M94 116q60 11 70-12l-3-37 11 15 1 11q10-12 17-3 5 14-18 17-25 29-78 9"
            />
            <path stroke="#994324" strokeWidth="2.4" d="M178 98q2-8 8-6" />
            <path
              fill="url(#spikes)"
              stroke="#20151b"
              d="M59 40l17 14-1-11 34 3-6-9 40 9 12-3 13 13-5 9 10 19 6-13 10 4 5-24-18-22"
            />
            <path
              fill="#584149"
              stroke="none"
              d="M59 32l31 7-12-19 42 10-10-19 25 14 13-20-4 21 23-12-11 20 19-7-21 13-16-6-13 3-18-7 5 7-40-1Z"
            />
            <path stroke="#1a1319" strokeWidth="6.2" d="M72 59q8-6 18-1m26-1q10-6 22 1" />
            <g stroke="#20151a" strokeWidth="5.5">
              <path
                fill="#ffd994"
                fillOpacity=".23"
                d="M64 68q9-6 34-1 5 9-2 24-10 4-23 0-9-2-9-23ZM109 68q17-5 39 1 3 27-11 27-19 2-25-5-4-4-3-23Z"
              />
              <path d="M99 73q4-3 10 1m40 1 23 6" />
            </g>
            <g data-joint="eyes" fill="#24141c" stroke="none">
              <ellipse cx="86" cy="78" rx="5.2" ry="9.3" />
              <ellipse cx="126" cy="80" rx="5.7" ry="9.9" />
              <g fill="#fff9e6">
                <circle cx="87" cy="74" r="1.85" />
                <circle cx="127" cy="76" r="2" />
              </g>
            </g>
            <path d="M103 85q-5 7 4 7" stroke="#853124" strokeWidth="2.6" />
            <path fill="#742222" d="M91 99q16 6 34 1-19 27-34-1Z" />
            <path d="M100 108q5-4 14 0-7 7-14 0" strokeWidth="1.3" fill="#ff8273" />
            <path d="M96 100q13 4 24 1" stroke="#fff6dd" strokeWidth="3" />
          </g>
        </g>
        <g data-joint="hello" stroke="#fffed6" strokeWidth="7">
          <path stroke="#975327" strokeWidth="10" opacity=".45" d="M12 47 3 34m24 3-3-19m20 16 6-16" />
          <path d="M12 46 3 33m24 3-3-19m20 16 6-16" />
        </g>
      </g>
    </svg>
  );
}

// Rear three-quarter pose. Hands are drawn knuckles-out, thumb toward the
// body. Mirroring each sleeve also mirrors the cuff and hand attached to it.
function Away() {
  const sides = [-1, 1];
  return (
    <g data-joint="back" display="none">
      {sides.map((side, i) => (
        <g key={side} data-joint={"heel" + i}>
          <path
            fill={i ? "#2e405f" : "#1c2946"}
            stroke="#1c1d31"
            d="M-17 -9 Q-20 21 -16 62 L15 64 Q20 37 18 -8Z"
          />
          <path fill="#151e36" stroke="none" d="M-15 -4H17L17 16L-6 24L7 27L-11 30L-8 49L-15 56Z" />
          <g data-joint={"shoe" + i}>
            <path fill="#fff6e4" d="M-15 2L14 3Q18 11 17 25Q17 34 -12 31L-22 26Q-26 21 -19 13Z" />
            <path
              fill="#e7ded1"
              stroke="#907a78"
              strokeWidth="2"
              d="M-15 23Q-3 21 17 23L17 29Q10 34 -13 31Z"
            />
            <path d="M-10 15Q-1 13 10 15" stroke="#c4956d" strokeWidth="3" />
            <path
              data-joint={"sole" + i}
              fill="#baa7a2"
              stroke="#3c2c38"
              strokeWidth="2.2"
              d="M-15 21Q-8 18 14 20L15 27Q12 34 -12 30Z"
            />
          </g>
          <path fill="#506080" stroke="#1f2134" d="M-18 52Q-3 55 17 52L17 63Q2 67 -18 63Z" />
        </g>
      ))}
      <g data-joint="rearTorso">
        <path fill="url(#skin)" d="M94 101H134L137 135H91Z" />
        <path fill="url(#sunny)" d="M80 125Q118 108 148 124L157 199Q131 213 74 201Z" />
        <path
          fill="#d97b0d"
          stroke="none"
          d="M83 126Q90 162 132 157L143 170L134 177L148 176L155 199L77 199L79 132Z"
        />
        <path
          fill="url(#sunny)"
          stroke="none"
          d="M83 150Q104 171 135 160L132 171L123 175L136 181L130 199H81Z"
        />
        <path fill="#f59a0d" d="M74 192Q111 198 155 190L157 202Q120 211 73 203Z" />
        {sides.map((side, i) => (
          <g key={side} data-joint={"rearArm" + i}>
            <g transform={"scale(" + -side + " 1)"}>
              <path fill="url(#sunny)" d="M10 -10Q-12 -15 -17 11L-20 34Q-7 42 9 37L14 8" />
              <path stroke="#ffe37d" strokeWidth="4.5" d="M-8 1Q-13 9 -12 18" />
              <g data-joint={"rearElbow" + i}>
                <path fill="url(#sunny)" d="M-13 -7Q-17 5 -12 26L11 29Q17 7 13 -5" />
                <path stroke="#bc6b12" strokeWidth="2.5" d="M10 -3L1 3M12 4L5 8" />
                <g data-joint={"wrist" + i}>
                  <path
                    fill="url(#skin)"
                    d="M-10 -3Q-15 11 -9 18Q-6 21 -3 20Q2 23 6 19L9 14Q15 16 14 10L10 0Z"
                  />
                  <path stroke="#b9582a" strokeWidth="2.1" d="M-5 18L-6 13M1 19V14M9 13L8 8" />
                </g>
                <path fill="#ffb210" d="M-14 19L14 22L12 32L-14 29Z" />
              </g>
            </g>
          </g>
        ))}
        <path fill="#dc7507" d="M76 119Q107 107 151 112L154 139Q142 155 118 161Q86 155 76 128Z" />
        <path fill="url(#sunny)" d="M75 113Q112 97 155 110Q168 142 119 155Q87 147 75 121Z" />
        <path fill="#ffe76d" stroke="none" d="M81 123Q108 132 148 120Q122 140 84 130Z" />
        <path stroke="#c76a12" strokeWidth="2.4" d="M96 137L115 144L138 134" />
        <g data-joint="rearHead">
          <path fill="url(#skin)" d="M58 46L84 35L129 85L105 116Q81 119 62 102Q55 94 58 85L53 80Z" />
          <path fill="#2d1e25" stroke="#22171f" d="M54 56L63 49L68 72L59 80Z" />
          <path
            fill="url(#spikes)"
            stroke="#211923"
            d="M60 62L44 42L56 41L41 19L75 28L68 7L101 20L102 1L126 14L151 -4L149 17L181 8L173 28L198 28L183 46L198 53L186 67L190 82L176 80Q173 103 149 112L151 121L133 117Q114 126 98 117L91 121L82 100L73 88L69 54Z"
          />
          <path
            fill="#5a4041"
            stroke="none"
            d="M51 27L84 38L78 20L112 31L109 12L131 27L143 12L140 36L166 23L157 39L177 38L166 45L146 44L133 49L114 40L119 48L87 40L83 46L70 38Z"
          />
          <path
            fill="#151421"
            stroke="none"
            d="M91 95L110 101L103 86L127 97L143 87L143 95L171 82Q166 102 142 109L144 115L132 112L117 118L98 113Z"
          />
          <path
            stroke="#1c1520"
            strokeWidth="5.7"
            fill="#5e4951"
            d="M52 67L64 67L66 91Q59 96 53 89ZM65 74L84 79"
          />
          <path fill="url(#skin)" d="M85 86Q82 73 72 76Q62 81 72 96Q80 105 89 98" />
          <path stroke="#ac5129" strokeWidth="2.6" d="M72 85Q76 81 80 91" />
        </g>
      </g>
    </g>
  );
}
