/**
 * @file
 * @copyright 2020 WarlockD (https://github.com/warlockd)
 * @author Original WarlockD (https://github.com/warlockd)
 * @author Changes stylemistake
 * @author Changes ThePotato97
 * @license MIT
 */

import { marked } from 'marked';
import {
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Box, Flex, Tabs, TextArea } from 'tgui-core/components';
import { clamp } from 'tgui-core/math';
import { BooleanLike, classes } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { sanitizeText } from '../sanitize';

const MAX_PAPER_LENGTH = 5000;

type StampTuple = [string, number, number, number];

type PaperSheetData = {
  edit_mode?: number;
  text?: string;
  max_length?: number;
  paper_color?: string;
  paper_state?: string;
  pen_color?: string;
  pen_font?: string;
  is_crayon?: BooleanLike;
  stamps?: StampTuple[] | null;
  stamp_class?: string;
  stamp_icon_state?: string;
  field_counter?: number;
  form_fields?: Record<string, string> | [] | null;
  edit_usr?: string;
  sizeX?: number;
  sizeY?: number;
  name?: string;
};

type StampImage = {
  sprite: string;
  x: number;
  y: number;
  rotate: number;
};

type PreviewOutput = {
  text: string;
  field_counter?: number;
  form_fields?: Record<string, string>;
};

const normalizeCssColor = (color: string | undefined, fallback: string) => {
  if (!color) {
    return fallback;
  }
  const trimmed = color.trim();
  if (/^[0-9a-fA-F]{6}$/.test(trimmed)) {
    return `#${trimmed}`;
  }
  return trimmed;
};

const textWidth = (text: string, font: string, fontSize: number) => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return text.length * fontSize * 0.6;
  }
  ctx.font = `${fontSize}px ${font}`;
  return ctx.measureText(text).width;
};

const setFontInText = (
  text: string,
  font: string,
  color: string,
  isBold = false,
) => {
  return (
    `<span style="color:${color};font-family:'${font}';` +
    (isBold ? 'font-weight:bold;' : '') +
    `">${text}</span>`
  );
};

const createIdHeader = (index: number) => `paperfield_${index}`;

const FIELD_REGEX = /\[(_+)\]/g;
const SIGN_REGEX = /%s(?:ign)?(?=\s|$)/gim;
const SIGN_TEST_REGEX = /%s(?:ign)?(?=\s|$)/i;

const createInputField = (
  length: number,
  width: string,
  font: string,
  fontSize: number,
  color: string,
  id: string,
) => {
  return (
    '[<input ' +
    'type="text" ' +
    `style="font:${fontSize}px '${font}';color:${color};min-width:${width};max-width:${width};" ` +
    `id="${id}" ` +
    `maxlength="${length}" ` +
    `size="${length}" ` +
    '/>]'
  );
};

const createFields = (
  txt: string,
  font: string,
  fontSize: number,
  color: string,
  counter: number,
) => {
  let nextCounter = counter;
  const retText = txt.replace(FIELD_REGEX, (match, p1: string) => {
    const width = `${textWidth(match, font, fontSize)}px`;
    return createInputField(
      p1.length,
      width,
      font,
      fontSize,
      color,
      createIdHeader(nextCounter++),
    );
  });
  return {
    counter: nextCounter,
    text: retText,
  };
};

const signDocument = (txt: string, color: string, user: string) => {
  return txt.replace(SIGN_REGEX, () =>
    setFontInText(user, 'Times New Roman', color, true),
  );
};

const runMarkedDefault = (value: string) => {
  const walkTokens = (token: marked.Token) => {
    const mutable = token as unknown as {
      type: string;
      href?: string;
      tokens?: marked.Token[];
    };
    switch (mutable.type) {
      case 'url':
      case 'autolink':
      case 'reflink':
      case 'link':
      case 'image':
        mutable.type = 'text';
        mutable.href = '';
        delete mutable.tokens;
        break;
    }
  };
  return marked.parse(value, {
    breaks: true,
    smartypants: true,
    smartLists: true,
    walkTokens,
    baseUrl: 'thisshouldbreakhttp',
  });
};

const checkAllFields = (
  txt: string,
  font: string,
  color: string,
  userName: string,
  isBold = false,
) => {
  const fieldTagRegex =
    /\[<input\s+(?!disabled)(.*?)\s+id="(paperfield_\d+)"(.*?)\/>\]/gm;
  let matches: RegExpExecArray | null;
  const values: Record<string, string> = {};
  const replace: { value: string; rawText: string }[] = [];

  while ((matches = fieldTagRegex.exec(txt)) !== null) {
    const fullMatch = matches[0];
    const id = matches[2];
    if (!id) {
      continue;
    }
    const dom = document.getElementById(id) as HTMLInputElement | null;
    const domText = dom?.value ? dom.value : '';
    if (domText.length === 0 || !dom) {
      continue;
    }
    const sanitizedText = sanitizeText(domText.trim(), false, []);
    if (sanitizedText.length === 0) {
      continue;
    }
    const target = dom.cloneNode(true) as HTMLInputElement;
    let fieldBold = isBold;
    if (SIGN_TEST_REGEX.test(sanitizedText)) {
      target.style.fontFamily = 'Times New Roman';
      fieldBold = true;
      target.defaultValue = userName;
    } else {
      target.style.fontFamily = font;
      target.defaultValue = sanitizedText;
    }
    if (fieldBold) {
      target.style.fontWeight = 'bold';
    }
    target.style.color = color;
    target.disabled = true;
    const wrap = document.createElement('div');
    wrap.appendChild(target);
    values[id] = sanitizedText;
    replace.push({ value: `[${wrap.innerHTML}]`, rawText: fullMatch });
  }

  let updatedText = txt;
  for (const item of replace) {
    updatedText = updatedText.replace(item.rawText, item.value);
  }
  return { text: updatedText, fields: values };
};

const pauseEvent = (e: Event) => {
  if (e.stopPropagation) {
    e.stopPropagation();
  }
  if (e.preventDefault) {
    e.preventDefault();
  }
  return false;
};

type StampProps = {
  image: StampImage;
  opacity?: number;
  stampRef?: RefObject<HTMLDivElement | null>;
};

const Stamp = ({ image, opacity = 1, stampRef }: StampProps) => {
  const stampTransform = {
    left: `${image.x}px`,
    top: `${image.y}px`,
    transform: `rotate(${image.rotate}deg)`,
    opacity,
  };
  return (
    <div
      ref={stampRef}
      className={classes(['Paper__Stamp', image.sprite])}
      style={stampTransform}
    />
  );
};

const setInputReadonly = (text: string, isReadOnly: boolean) => {
  return isReadOnly
    ? text.replace(/<input\s[^d]/g, '<input disabled ')
    : text.replace(/<input\sdisabled\s/g, '<input ');
};

type PaperSheetViewProps = {
  value?: string;
  stamps?: StampTuple[];
  backgroundColor?: string;
  isReadOnly?: boolean;
};

const PaperSheetView = ({
  value = '',
  stamps = [],
  backgroundColor,
  isReadOnly = false,
}: PaperSheetViewProps) => {
  const textHtml = useMemo(
    () => ({
      __html: `<span class="paper-text">${setInputReadonly(value, isReadOnly)}</span>`,
    }),
    [value, isReadOnly],
  );

  return (
    <Box
      position="relative"
      backgroundColor={backgroundColor}
      width="100%"
      height="100%"
    >
      {/* eslint-disable-next-line react/no-danger */}
      <Box
        className="Paper__Page"
        color="black"
        fillPositionedParent
        width="100%"
        height="100%"
        dangerouslySetInnerHTML={textHtml}
        p="10px"
      />
      {stamps.map((stamp, index) => (
        <Stamp
          key={`${stamp[0]}-${index}`}
          image={{
            sprite: stamp[0],
            x: stamp[1],
            y: stamp[2],
            rotate: stamp[3],
          }}
        />
      ))}
    </Box>
  );
};

type PaperSheetStamperProps = {
  value: string;
  stampClass: string;
  stamps: StampTuple[];
};

const PaperSheetStamper = ({
  value,
  stampClass,
  stamps,
}: PaperSheetStamperProps) => {
  const { act, data } = useBackend<PaperSheetData>();
  const [stampState, setStampState] = useState({ x: 0, y: 0, rotate: 0 });
  const stampStateRef = useRef(stampState);
  stampStateRef.current = stampState;
  const activeStampRef = useRef<HTMLDivElement>(null);

  const stampIconState = data.stamp_icon_state || '';

  useEffect(() => {
    const findStampPosition = (e: MouseEvent) => {
      const windowRef = document.querySelector('.Layout__content');
      const stamp = activeStampRef.current;
      if (!windowRef || !stamp) {
        return null;
      }

      const rect = windowRef.getBoundingClientRect();
      const stampHeight = stamp.clientHeight;
      const stampWidth = stamp.clientWidth;
      const prev = stampStateRef.current;
      const isRotating = e.shiftKey;

      const mouseX = e.clientX - rect.left + windowRef.scrollLeft;
      const mouseY = e.clientY - rect.top + windowRef.scrollTop;

      const currentWidth = isRotating ? prev.x : mouseX - stampWidth / 2;
      const currentHeight = isRotating ? prev.y : mouseY - stampHeight / 2;

      const widthMax = Math.max(0, windowRef.clientWidth - stampWidth);
      const heightMax = Math.max(0, windowRef.scrollHeight - stampHeight);

      const radians = Math.atan2(
        mouseX - (currentWidth + stampWidth / 2),
        mouseY - (currentHeight + stampHeight / 2),
      );
      const rotate = isRotating ? radians * (180 / Math.PI) * -1 : prev.rotate;

      return {
        x: clamp(currentWidth, 0, widthMax),
        y: clamp(currentHeight, 0, heightMax),
        rotate,
      };
    };

    const handleMouseMove = (e: MouseEvent) => {
      const pos = findStampPosition(e);
      if (!pos) {
        return;
      }
      pauseEvent(e);
      setStampState(pos);
    };

    const handleMouseClick = (e: MouseEvent) => {
      const windowRef = document.querySelector('.Layout__content');
      const topLimit = windowRef ? windowRef.getBoundingClientRect().top : 30;
      if (e.clientY <= topLimit) {
        return;
      }
      const pos = stampStateRef.current;
      act('stamp', {
        x: pos.x,
        y: pos.y,
        r: pos.rotate,
        stamp_class: stampClass,
        stamp_icon_state: stampIconState,
      });
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('click', handleMouseClick);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('click', handleMouseClick);
    };
  }, [act, stampClass, stampIconState]);

  const currentPos: StampImage = {
    sprite: stampClass,
    x: stampState.x,
    y: stampState.y,
    rotate: stampState.rotate,
  };

  return (
    <>
      <PaperSheetView isReadOnly value={value} stamps={stamps} />
      <Stamp stampRef={activeStampRef} opacity={0.5} image={currentPos} />
    </>
  );
};

type EditModeTab = 'Edit' | 'Preview' | 'confirm' | 'save';

type PaperSheetEditProps = {
  value: string;
  textColor: string;
  fontFamily: string;
  stamps: StampTuple[];
  backgroundColor: string;
};

const PaperSheetEdit = ({
  value,
  textColor,
  fontFamily,
  stamps,
  backgroundColor,
}: PaperSheetEditProps) => {
  const { act, data } = useBackend<PaperSheetData>();
  const {
    text = '',
    pen_color = 'black',
    pen_font = 'Verdana',
    is_crayon = false,
    field_counter = 1,
    edit_usr = '',
    max_length = MAX_PAPER_LENGTH,
  } = data;

  const [previewSelected, setPreviewSelected] =
    useState<EditModeTab>('Preview');
  const [textareaText, setTextareaText] = useState('');

  const createPreview = useCallback(
    (inputValue: string, shouldProcessFields = false): PreviewOutput => {
      const out: PreviewOutput = { text };
      let trimmed = inputValue.trim();
      if (trimmed.length > 0) {
        trimmed += trimmed[trimmed.length - 1] === '\n' ? ' \n' : '\n \n';
        const sanitized = sanitizeText(trimmed);
        const signed = signDocument(sanitized, pen_color, edit_usr);
        const fielded = createFields(
          signed,
          pen_font,
          12,
          pen_color,
          field_counter,
        );
        const formatted = runMarkedDefault(fielded.text);
        const fonted = setFontInText(
          formatted,
          pen_font,
          pen_color,
          Boolean(is_crayon),
        );
        out.text += fonted;
        out.field_counter = fielded.counter;
      }
      if (shouldProcessFields) {
        const finalProcessing = checkAllFields(
          out.text,
          pen_font,
          pen_color,
          edit_usr,
          Boolean(is_crayon),
        );
        out.text = finalProcessing.text;
        out.form_fields = finalProcessing.fields;
      }
      return out;
    },
    [text, pen_color, pen_font, is_crayon, field_counter, edit_usr],
  );

  const combinedText = useMemo(
    () => createPreview(textareaText).text,
    [createPreview, textareaText],
  );

  const handleInput = (nextValue: string) => {
    if (nextValue === textareaText) {
      return;
    }
    const baseLength = (value || '').length;
    const remaining = Math.max(0, max_length - baseLength);
    const clampedValue =
      nextValue.length > remaining ? nextValue.slice(0, remaining) : nextValue;
    if (clampedValue === textareaText) {
      return;
    }
    setTextareaText(clampedValue);
  };

  const handleSaveConfirm = () => {
    const finalProcessing = createPreview(textareaText, true);
    act('save', finalProcessing);
    setTextareaText('');
    setPreviewSelected('save');
  };

  const handleDoneClick = () => {
    if (previewSelected === 'confirm') {
      handleSaveConfirm();
    } else {
      setPreviewSelected('confirm');
    }
  };

  return (
    <Flex direction="column" fillPositionedParent>
      <Flex.Item>
        <Tabs>
          <Tabs.Tab
            key="marked_edit"
            textColor="black"
            backgroundColor={previewSelected === 'Edit' ? 'grey' : 'white'}
            selected={previewSelected === 'Edit'}
            onClick={() => setPreviewSelected('Edit')}
          >
            Edit
          </Tabs.Tab>
          <Tabs.Tab
            key="marked_preview"
            textColor="black"
            backgroundColor={previewSelected === 'Preview' ? 'grey' : 'white'}
            selected={previewSelected === 'Preview'}
            onClick={() => setPreviewSelected('Preview')}
          >
            Preview
          </Tabs.Tab>
          <Tabs.Tab
            key="marked_done"
            textColor="black"
            backgroundColor={
              previewSelected === 'confirm'
                ? 'red'
                : previewSelected === 'save'
                  ? 'grey'
                  : 'white'
            }
            selected={
              previewSelected === 'confirm' || previewSelected === 'save'
            }
            onClick={handleDoneClick}
          >
            {previewSelected === 'confirm' ? 'Confirm' : 'Save'}
          </Tabs.Tab>
        </Tabs>
      </Flex.Item>
      <Flex.Item grow={1} basis={1}>
        {previewSelected === 'Edit' ? (
          <TextArea
            value={textareaText}
            textColor={textColor}
            fontFamily={fontFamily}
            height={`${Math.max(120, window.innerHeight - 80)}px`}
            backgroundColor={backgroundColor}
            onChange={(nextValue) => handleInput(nextValue)}
          />
        ) : (
          <PaperSheetView
            value={combinedText}
            stamps={stamps}
            backgroundColor={backgroundColor}
          />
        )}
      </Flex.Item>
    </Flex>
  );
};

export const PaperSheet = () => {
  const { data } = useBackend<PaperSheetData>();
  const {
    edit_mode = 0,
    text = '',
    paper_color,
    pen_color = 'black',
    pen_font = 'Verdana',
    stamps,
    stamp_class = '',
    sizeX,
    sizeY,
    name,
  } = data;

  const normalizedPaperColor = normalizeCssColor(paper_color, 'white');
  const stampList = Array.isArray(stamps) ? stamps : [];

  const renderMode = (mode: number) => {
    switch (mode) {
      case 0:
        return <PaperSheetView value={text} stamps={stampList} isReadOnly />;
      case 1:
        return (
          <PaperSheetEdit
            value={text}
            textColor={pen_color}
            fontFamily={pen_font}
            stamps={stampList}
            backgroundColor={normalizedPaperColor}
          />
        );
      case 2:
        return (
          <PaperSheetStamper
            value={text}
            stamps={stampList}
            stampClass={stamp_class}
          />
        );
      default:
        return 'ERROR ERROR WE CANNOT BE HERE!!';
    }
  };

  return (
    <Window
      title={name || undefined}
      theme="paper"
      width={sizeX || 400}
      height={sizeY || 500}
    >
      <Window.Content backgroundColor={normalizedPaperColor} scrollable>
        <Box id="page" fillPositionedParent>
          {renderMode(edit_mode)}
        </Box>
      </Window.Content>
    </Window>
  );
};
