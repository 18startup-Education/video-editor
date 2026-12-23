import React from 'react';
import {Composition} from 'remotion';
import {Edit, EditProps} from './Edit';
import {Promo, PromoProps} from './Promo';
import {Testimonial, TestimonialProps} from './Testimonial';
import {AlumniStory, AlumniProps} from './AlumniStory';
import {Story, StoryProps} from './Story';
import {PaperTale, PaperTaleProps} from './PaperTale';
import {LieBalloon, LieBalloonProps, NAME_PAUSE as LB_PAUSE} from './LieBalloon';
import {Chintu, ChintuProps, chintuDuration} from './Chintu';
import {ChintuAvatar} from './ChintuAvatar';
import {Tatayya, TatayyaProps, tatayyaDuration} from './Tatayya';
import {Bujji, BujjiProps, bujjiDuration} from './Bujji';
import {PatienceSeed, SeedProps, seedDuration} from './PatienceSeed';
import {TrashMountain, TrashProps, trashDuration} from './TrashMountain';
import {CopyCloud, CopyCloudProps, copyCloudDuration} from './CopyCloud';
import {GreedyGrab, GreedyGrabProps, greedyGrabDuration} from './GreedyGrab';
import {CoinShadow, CoinShadowProps, coinShadowDuration} from './CoinShadow';
import {SlowTabelu, SlowTabeluProps, slowTabeluDuration} from './SlowTabelu';
import {DoLater, doLaterDuration, type DoLaterProps} from './DoLater';
import {AngryCloudFilm, AngryCloudProps, angryCloudDuration} from './AngryCloud';
import {Guide, GuideProps} from './Guide';
import {CutSource, CutSourceProps, cutFrames} from './CutSource';

const defaults: EditProps = {
  project: 'demo', format: '16:9', fps: 30, durationInFrames: 300,
  segments: [], zooms: [], captions: [], highlights: [], titles: [], lowerThirds: [],
  splitScreens: [], cards: [], listCards: [], statCards: [], screenshots: [], slides: [], sfx: [], music: null, grade: {},
};

// Composition "Edit" is driven by projects/<name>/work/edit.json (passed with --props).
export const Root: React.FC = () => (
  <>
  <Composition
    id="CutSource"
    component={CutSource}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30}
    defaultProps={{src: '', fps: 30, width: 1080, height: 1920, segments: []} as CutSourceProps}
    calculateMetadata={async ({props}) => ({
      fps: props.fps, width: props.width, height: props.height,
      durationInFrames: Math.max(1, cutFrames(props).reduce((n, c) => n + c.d, 0)),
    })}
  />
  <Composition
    id="AlumniStory"
    component={AlumniStory}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={300}
    defaultProps={{fps: 30, durationInFrames: 300, src: '', srcW: 1080, srcH: 1920, framings: {}, shots: [], boards: [], brolls: [], captions: []} as AlumniProps}
    calculateMetadata={async ({props}) => ({fps: props.fps, durationInFrames: props.durationInFrames})}
  />
  <Composition
    id="Testimonial"
    component={Testimonial}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={300}
    defaultProps={{fps: 30, durationInFrames: 300, src: '', srcW: 1080, srcH: 1920, framings: {}, shots: [], panels: [], captions: []} as TestimonialProps}
    calculateMetadata={async ({props}) => ({fps: props.fps, durationInFrames: props.durationInFrames})}
  />
  <Composition
    id="Promo"
    component={Promo}
    width={1920}
    height={1080}
    fps={25}
    durationInFrames={7752}
    defaultProps={{fps: 25, durationInFrames: 7752, src: '', audio: '', logo: '', scenes: [], captions: []} as PromoProps}
    calculateMetadata={async ({props}) => ({fps: props.fps, durationInFrames: props.durationInFrames})}
  />
  <Composition
    id="Guide"
    component={Guide}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={300}
    defaultProps={{fps: 30, durationInFrames: 300, audio: '', logo: '', scenes: [], captions: []} as GuideProps}
    calculateMetadata={async ({props}) => ({fps: props.fps, durationInFrames: props.durationInFrames})}
  />
  <Composition
    id="Story"
    component={Story}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={300}
    defaultProps={{format: '16:9', fps: 30, durationInFrames: 300, shots: [], captions: []} as StoryProps}
    calculateMetadata={async ({props}) => ({width: props.format === '9:16' ? 1080 : 1920, height: props.format === '9:16' ? 1920 : 1080, fps: props.fps, durationInFrames: props.durationInFrames})}
  />
  <Composition
    id="PaperTale"
    component={PaperTale}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={315}
    defaultProps={{audio: []} as PaperTaleProps}
  />
  <Composition
    id="Chintu"
    component={Chintu}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1800}
    defaultProps={{lines: [{who: 'nar', text: '', dur: 2}], audio: []} as ChintuProps}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.ceil(chintuDuration(props) * 30)})}
  />
  <Composition
    id="Tatayya"
    component={Tatayya}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1780}
    defaultProps={{lines: [{who: 'nar', text: '', dur: 2}], audio: []} as TatayyaProps}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.ceil(tatayyaDuration(props) * 30)})}
  />
  <Composition
    id="Bujji"
    component={Bujji}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1680}
    defaultProps={{lines: [{who: 'nar', text: '', dur: 2}], audio: []} as BujjiProps}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.ceil(bujjiDuration(props) * 30)})}
  />
  <Composition
    id="PatienceSeed"
    component={PatienceSeed}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1700}
    defaultProps={{lines: [{who: 'nar', text: '', dur: 2}], audio: []} as SeedProps}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.ceil(seedDuration(props) * 30)})}
  />
  <Composition
    id="TrashMountain"
    component={TrashMountain}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1770}
    defaultProps={{lines: [{who: 'nar', text: '', dur: 2}], audio: []} as TrashProps}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.ceil(trashDuration(props) * 30)})}
  />
  <Composition
    id="CopyCloud"
    component={CopyCloud}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1770}
    defaultProps={{lines: [{who: 'nar', text: '', dur: 2}], audio: []} as CopyCloudProps}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.ceil(copyCloudDuration(props) * 30)})}
  />
  <Composition
    id="GreedyGrab"
    component={GreedyGrab}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1770}
    defaultProps={{lines: [{who: 'nar', text: '', dur: 2}], audio: []} as GreedyGrabProps}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.ceil(greedyGrabDuration(props) * 30)})}
  />
  <Composition
    id="CoinShadow"
    component={CoinShadow}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1770}
    defaultProps={{lines: [{who: 'nar', text: '', dur: 2}], audio: []} as CoinShadowProps}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.ceil(coinShadowDuration(props) * 30)})}
  />
  <Composition
    id="SlowTabelu"
    component={SlowTabelu}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1770}
    defaultProps={{lines: [{who: 'nar', text: '', dur: 2}], audio: []} as SlowTabeluProps}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.ceil(slowTabeluDuration(props) * 30)})}
  />
  <Composition
    id="AngryCloud"
    component={AngryCloudFilm}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1770}
    defaultProps={{lines: [{who: 'nar', text: '', dur: 2}], audio: []} as AngryCloudProps}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.ceil(angryCloudDuration(props) * 30)})}
  />
  <Composition
    id="DoLater"
    component={DoLater}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1770}
    defaultProps={{lines: [{who: 'nar', text: '', dur: 2}], audio: []} as DoLaterProps}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.ceil(doLaterDuration(props) * 30)})}
  />
  <Composition
    id="LieBalloon"
    component={LieBalloon}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1797 + Math.round(LB_PAUSE * 30)}
    defaultProps={{audio: []} as LieBalloonProps}
  />
  <Composition
    id="Edit"
    component={Edit}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={300}
    defaultProps={defaults}
    calculateMetadata={async ({props}) => {
      const portrait = props.format === '9:16';
      return {
        width: portrait ? 1080 : 1920,
        height: portrait ? 1920 : 1080,
        fps: props.fps,
        durationInFrames: props.durationInFrames,
      };
    }}
  />
  {/* Instagram profile picture: Chintu laughing (one frame, 1080x1080) */}
  <Composition id="ChintuAvatar" component={ChintuAvatar} width={1080} height={1080} fps={30} durationInFrames={1} />
  </>
);
