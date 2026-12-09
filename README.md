<!-- Hero + Kinetic Marquee (Auto-switches between Dark & Light GitHub themes) -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/hero-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./assets/hero-light.svg" />
  <img alt="Shubham Bhardwaj — Software Developer" src="./assets/hero-dark.svg" width="100%" />
</picture>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/marquee-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./assets/marquee-light.svg" />
  <img alt="Taveon LABS · Digii+ · Robotics Club · Robothon 3.0" src="./assets/marquee-dark.svg" width="100%" />
</picture>

<!-- Architectural Quick-Jump Bar -->
<div align="center">
  <br />
  <a href="#taveon-labs"><kbd>&nbsp;01 · TAVEON LABS&nbsp;</kbd></a>
  &nbsp;
  <a href="#additional-work"><kbd>&nbsp;02 · ADDITIONAL WORK&nbsp;</kbd></a>
  &nbsp;
  <a href="#work-map"><kbd>&nbsp;03 · WORK MAP&nbsp;</kbd></a>
  &nbsp;
  <a href="#engineering-stack"><kbd>&nbsp;04 · STACK&nbsp;</kbd></a>
  &nbsp;
  <a href="#channels"><kbd>&nbsp;05 · CHANNELS&nbsp;</kbd></a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="https://play.google.com/store/apps/details?id=com.maitri.mobile"><kbd>&nbsp;DIGII+ ↗&nbsp;</kbd></a>
  &nbsp;
  <a href="https://www.linkedin.com/in/mr-shubham-bhardwaj/"><kbd>&nbsp;LINKEDIN ↗&nbsp;</kbd></a>
</div>

<br />

---

<a id="taveon-labs"></a>

#### `01` &nbsp; TAVEON LABS &nbsp;—&nbsp; <sub>SHIPPED APPLICATION</sub>

<a href="https://play.google.com/store/apps/details?id=com.maitri.mobile">
  <img src="./assets/work-digii.svg" alt="Taveon LABS — Digii+ on Google Play" width="100%" />
</a>

<table width="100%">
  <tr>
    <td width="24%" align="left">
      <sub>STUDIO</sub><br />
      <strong>Taveon LABS</strong>
    </td>
    <td width="26%" align="left">
      <sub>PRODUCT</sub><br />
      <strong>Digii+</strong> &nbsp;<sub>(Live on Play Store)</sub>
    </td>
    <td width="26%" align="left">
      <sub>PACKAGE</sub><br />
      <code>com.maitri.mobile</code>
    </td>
    <td width="24%" align="right">
      <a href="https://play.google.com/store/apps/details?id=com.maitri.mobile"><kbd>&nbsp;PLAY STORE ↗&nbsp;</kbd></a>
      <br />
      <sub><a href="https://play.google.com/store/apps/dev?id=9213099417930882726">Studio Store</a> · <a href="https://www.linkedin.com/company/taveon-labs">LinkedIn</a></sub>
    </td>
  </tr>
</table>

<br />

---

<a id="additional-work"></a>

#### `02` &nbsp; ADDITIONAL WORK &nbsp;—&nbsp; <sub>COMMUNITY &amp; EXTERNAL ENGINEERING</sub>

<a href="https://github.com/lukan-lawslaf/Robothon-3.O-">
  <img src="./assets/work-robothon.svg" alt="Additional Work — Robotics Club Robothon 3.0" width="100%" />
</a>

<table width="100%">
  <thead>
    <tr>
      <th align="left" width="8%"><sub>IDX</sub></th>
      <th align="left" width="24%"><sub>PROJECT</sub></th>
      <th align="left" width="22%"><sub>ORGANIZATION</sub></th>
      <th align="left" width="28%"><sub>ROLE</sub></th>
      <th align="right" width="18%"><sub>SOURCE</sub></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>01</code></td>
      <td><strong>Robothon 3.0</strong></td>
      <td>Robotics Club</td>
      <td>Volunteer Web Developer</td>
      <td align="right"><a href="https://github.com/lukan-lawslaf/Robothon-3.O-"><kbd>&nbsp;REPO ↗&nbsp;</kbd></a></td>
    </tr>
  </tbody>
</table>

<br />

---

<a id="work-map"></a>

#### `03` &nbsp; WORK ARCHITECTURE &nbsp;—&nbsp; <sub>STUDIO &amp; COMMUNITY MAP</sub>

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'lineColor': '#7A7A85', 'fontFamily': 'ui-monospace, SFMono-Regular, Menlo, monospace', 'fontSize': '12px' }}}%%
flowchart LR
    DEV["SHUBHAM BHARDWAJ<br/>Software Developer"]

    LAB["TAVEON LABS<br/>Independent App Lab"]
    DIGII["DIGII+<br/>Google Play · Live"]

    ADD["ADDITIONAL WORK<br/>Community & External"]
    ROBO["ROBOTICS CLUB<br/>Robothon 3.0 Web"]

    DEV --> LAB
    LAB --> DIGII
    DEV --> ADD
    ADD --> ROBO

    style DEV fill:#0B0B0E,stroke:#FF2E00,stroke-width:2px,color:#EFECE6
    style LAB fill:#0B0B0E,stroke:#EFECE6,stroke-width:1.5px,color:#EFECE6
    style DIGII fill:#081410,stroke:#10B981,stroke-width:2px,color:#EFECE6
    style ADD fill:#0B0B0E,stroke:#7A7A85,stroke-width:1.5px,color:#EFECE6
    style ROBO fill:#160C08,stroke:#EA580C,stroke-width:2px,color:#EFECE6
