import React, {
  useState,
  useRef,
  useLayoutEffect,
  useEffect,
  forwardRef,
  useImperativeHandle,
} from 'react';
import { diffRiseCharacters } from '../utils/riseMotionCore';
import '../styles/RiseMotionInput.css';

/**
 * RiseMotionInput - Text input with per-character rise motion.
 * - Framework-agnostic motion logic.
 * - Animates ONLY transform and opacity (opacity 0 -> 1, translateY 9px -> 0 over ~220ms).
 * - Rendered as inline character spans over a transparent native input.
 * - Deleted characters remove instantly.
 * - Never animates on programmatic changes — only user keystrokes.
 * - Shows characters instantly under prefers-reduced-motion.
 */
const DEFAULT_EMPTY_OBJ = {};

const RiseMotionInput = forwardRef(function RiseMotionInput(
  {
    type = 'text',
    value = '',
    onChange,
    placeholder = '',
    className = '',
    containerClassName = '',
    containerStyle = DEFAULT_EMPTY_OBJ,
    style = DEFAULT_EMPTY_OBJ,
    onKeyDown,
    onBeforeInput,
    onScroll,
    disabled = false,
    autoComplete,
    autoCapitalize,
    required = false,
    id,
    name,
    'aria-label': ariaLabel,
    ...rest
  },
  forwardedRef
) {
  const innerRef = useRef(null);
  const overlayRef = useRef(null);
  useImperativeHandle(forwardedRef, () => innerRef.current);

  const [charItems, setCharItems] = useState([]);
  const [overlayStyle, setOverlayStyle] = useState({});
  const isUserKeystrokeRef = useRef(false);
  const prevValueRef = useRef(value);

  const isPassword = type === 'password';
  const styleColor = style?.color;

  // Synchronize overlay style with input computed metrics (padding, font, letter-spacing)
  useLayoutEffect(() => {
    const input = innerRef.current;
    if (!input) return;

    const comp = window.getComputedStyle(input);
    const newStyle = {
      paddingTop: comp.paddingTop,
      paddingRight: comp.paddingRight,
      paddingBottom: comp.paddingBottom,
      paddingLeft: comp.paddingLeft,
      fontFamily: comp.fontFamily,
      fontSize: comp.fontSize,
      fontWeight: comp.fontWeight,
      letterSpacing: comp.letterSpacing,
      lineHeight: comp.lineHeight,
      color: styleColor || 'inherit',
      textAlign: comp.textAlign,
    };

    setOverlayStyle((prev) => {
      const keys = Object.keys(newStyle);
      const isIdentical = keys.length === Object.keys(prev).length && keys.every((k) => prev[k] === newStyle[k]);
      return isIdentical ? prev : newStyle;
    });
  }, [className, type, styleColor]);

  // Synchronize characters when value changes
  useEffect(() => {
    const nextVal = String(value ?? '');
    const isKeystroke = isUserKeystrokeRef.current;

    setCharItems((prev) =>
      diffRiseCharacters(prev, nextVal, isKeystroke, isPassword)
    );

    prevValueRef.current = nextVal;

    // Reset user keystroke flag on next microtask / frame
    const rafId = requestAnimationFrame(() => {
      isUserKeystrokeRef.current = false;
    });

    return () => cancelAnimationFrame(rafId);
  }, [value, isPassword]);

  // Sync scroll between native input and overlay
  const handleScroll = (e) => {
    if (overlayRef.current && innerRef.current) {
      overlayRef.current.scrollLeft = innerRef.current.scrollLeft;
    }
    if (onScroll) onScroll(e);
  };

  const handleKeyDown = (e) => {
    isUserKeystrokeRef.current = true;
    if (onKeyDown) onKeyDown(e);
  };

  const handleBeforeInput = (e) => {
    if (e.isTrusted) isUserKeystrokeRef.current = true;
    if (onBeforeInput) onBeforeInput(e);
  };

  const handleChange = (e) => {
    if (e.isTrusted) isUserKeystrokeRef.current = true;
    if (onChange) onChange(e);
    if (overlayRef.current && innerRef.current) {
      overlayRef.current.scrollLeft = innerRef.current.scrollLeft;
    }
  };

  return (
    <div
      className={`rise-input-container ${containerClassName}`}
      style={{
        position: 'relative',
        width: '100%',
        ...containerStyle,
      }}
    >
      {/* Overlay row of inline character spans */}
      <div
        ref={overlayRef}
        className="rise-input-overlay"
        style={overlayStyle}
        aria-hidden="true"
      >
        {charItems.map((item) => (
          <span
            key={item.id}
            className={`rise-char ${item.animate ? 'is-animating' : ''}`}
          >
            {item.displayChar}
          </span>
        ))}
      </div>

      {/* Native transparent input (maintains caret, selection, virtual keyboard, accessibility) */}
      <input
        ref={innerRef}
        type={type}
        id={id}
        name={name}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onBeforeInput={handleBeforeInput}
        onScroll={handleScroll}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        autoComplete={autoComplete}
        autoCapitalize={autoCapitalize}
        aria-label={ariaLabel}
        className={`rise-native-input ${className}`}
        style={style}
        {...rest}
      />
    </div>
  );
});

export default RiseMotionInput;
