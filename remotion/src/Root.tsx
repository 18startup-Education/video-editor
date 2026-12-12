import React from 'react';
import {Composition} from 'remotion';
import {Edit, EditProps} from './Edit';
import {Promo, PromoProps} from './Promo';
import {Testimonial, TestimonialProps} from './Testimonial';
import {AlumniStory, AlumniProps} from './AlumniStory';
import {Story, StoryProps} from './Story';
import {PaperTale, PaperTaleProps} from './PaperTale';
import {LieBalloon, LieBalloonProps} from './LieBalloon';
import {Chintu, ChintuProps, chintuDuration} from './Chintu';
import {Tatayya, TatayyaProps, tatayyaDuration} from './Tatayya';
import {Bujji, BujjiProps, bujjiDuration} from './Bujji';
import {PatienceSeed, SeedProps, seedDuration} from './PatienceSeed';

const defaults: EditProps = {
  project: 'demo', format: '16:9', fps: 30, durationInFrames: 300,
  segments: [], zooms: [], captions: [], highlights: [], titles: [], lowerThirds: [],
  splitScreens: [], cards: [], listCards: [], statCards: [], screenshots: [], slides: [], sfx: [], music: null, grade: {},
};

// Composition "Edit" is driven by projects/<name>/work/edit.json (passed with --props).
export const Root: React.FC = () => (
  <>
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
    id="LieBalloon"
    component={LieBalloon}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1797}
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
  </>
);
