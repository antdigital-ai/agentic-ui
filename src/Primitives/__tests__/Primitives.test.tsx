import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  Button,
  ConfigProvider,
  Dropdown,
  Form,
  Image,
  Input,
  Modal,
  Radio,
  Segmented,
  Select,
  theme,
  Tree,
} from '..';
import { genStyleHooks } from '../../Hooks/useStyle';
import { compileStyles, Keyframes } from '../css';
describe('independent primitives', () => {
  it('shares styles across unrelated provider changes but isolates themes and prefixes', () => {
    const compile = vi.fn((t: { componentCls: string; colorText: string }) => ({
      [t.componentCls]: { color: t.colorText },
    }));
    const useStyle = genStyleHooks('SharedStyles', compile);
    function Child() {
      useStyle('shared-example');
      return null;
    }
    const { rerender } = render(
      <ConfigProvider locale={{ locale: 'en' }}>
        <Child />
      </ConfigProvider>,
    );
    rerender(
      <ConfigProvider locale={{ locale: 'zh' }}>
        <Child />
      </ConfigProvider>,
    );
    expect(compile).toHaveBeenCalledTimes(1);
    rerender(
      <ConfigProvider prefixCls="new">
        <Child />
      </ConfigProvider>,
    );
    expect(compile).toHaveBeenCalledTimes(2);
    rerender(
      <ConfigProvider theme={{ token: { colorText: '#123456' } }}>
        <Child />
      </ConfigProvider>,
    );
    expect(compile).toHaveBeenCalledTimes(3);
    expect(
      document.head.querySelector('style[data-agentic=SharedStyles]')
        ?.textContent,
    ).toContain('#123456');
  });

  it('maintains independent sheets for each CSP nonce and releases them on unmount', () => {
    const useStyle = genStyleHooks('NonceExample', () => ({
      '.test-nonce': { display: 'flex' },
    }));
    function Child() {
      useStyle('sample');
      return null;
    }
    const mount = (nonce: string) =>
      render(
        <ConfigProvider csp={{ nonce }}>
          <Child />
        </ConfigProvider>,
      );
    const a = mount('a'),
      b = mount('b'),
      a2 = mount('a');
    const nonces = () =>
      Array.from(
        document.querySelectorAll<HTMLStyleElement>(
          'style[data-agentic=NonceExample]',
        ),
        (s) => s.nonce,
      );
    expect(nonces()).toEqual(['a', 'b']);
    a.unmount();
    expect(nonces()).toEqual(['a', 'b']);
    b.unmount();
    expect(nonces()).toEqual(['a']);
    a2.unmount();
    expect(nonces()).toEqual([]);
  });
  it('filters a single combobox and restores its label on Escape', () => {
    const change = vi.fn();
    render(
      <Select
        showSearch
        aria-label="Pick"
        onChange={change}
        options={[
          { value: 1, label: 'one' },
          { value: 2, label: 'other', disabled: true },
          { value: 3, label: 'omega' },
        ]}
      />,
    );
    const input = screen.getByRole('combobox', { name: 'Pick' });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'o' } });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input).toHaveValue('omega');
    expect(change).toHaveBeenCalledWith(
      3,
      expect.objectContaining({ label: 'omega' }),
    );
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.change(input, { target: { value: 'on' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input).toHaveValue('omega');
    expect(change).toHaveBeenCalledTimes(1);
  });

  it('groups native radio buttons without combining independent groups', () => {
    const change = vi.fn();
    render(
      <>
        <Radio.Group buttonStyle="solid" value="one" onChange={change}>
          <Radio.Button value="one">First</Radio.Button>
          <Radio.Button value="two">Second</Radio.Button>
        </Radio.Group>
        <Radio.Group value="one">
          <Radio.Button value="one">Other</Radio.Button>
        </Radio.Group>
      </>,
    );
    const [first, second, other] = screen.getAllByRole('radio');
    expect(first).toBeChecked();
    expect(other).toBeChecked();
    expect(first.getAttribute('name')).toBe(second.getAttribute('name'));
    expect(first.getAttribute('name')).not.toBe(other.getAttribute('name'));
    fireEvent.click(second);
    expect(change).toHaveBeenCalledOnce();
  });

  it('navigates only previewable images and supports keyboard controls', () => {
    render(
      <Image.PreviewGroup>
        <Image src="a.png" alt="First" />
        <Image src="b.png" alt="Skip" preview={false} />
        <Image src="c.png" alt="Last" />
      </Image.PreviewGroup>,
    );
    fireEvent.keyDown(screen.getByAltText('First'), { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Next image' }));
    expect(screen.getByRole('dialog').querySelector('img')).toHaveAttribute(
      'src',
      'c.png',
    );
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    expect(screen.getByRole('dialog').querySelector('img')).toHaveAttribute(
      'src',
      'a.png',
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('compiles grouped nested selectors, keyframes, at-rules and unitless values', () => {
    const css = compileStyles({
      '.x,.y': {
        '&:is(a,b), &:focus': { marginTop: 4, lineHeight: 1.5 },
        '@media (width < 600px)': { opacity: 0.8 },
        animationName: new Keyframes('pulse', { to: { opacity: 0 } }),
      },
    });
    expect(css).toContain(
      '.x:is(a,b),.x:focus,.y:is(a,b),.y:focus{margin-top:4px;line-height:1.5;}',
    );
    expect(css).toContain('@keyframes pulse{to{opacity:0;}}');
    expect(css).toContain('@media (width < 600px){.x,.y{opacity:0.8;}}');
  });
  it('shares a stylesheet and releases it after the last consumer', () => {
    const useStyle = genStyleHooks('ThemedTest', (t) => ({
      [t.componentCls]: { color: t.colorPrimary },
    }));
    function Child() {
      useStyle('local-demo');
      return <Button>Go</Button>;
    }
    const { unmount } = render(
      <ConfigProvider
        prefixCls="local"
        csp={{ nonce: 'abc' }}
        theme={{
          algorithm: theme.darkAlgorithm,
          token: { colorPrimary: '#8a3eff' },
        }}
      >
        <Child />
        <Child />
      </ConfigProvider>,
    );
    const sheets = document.head.querySelectorAll<HTMLStyleElement>(
      'style[data-agentic=ThemedTest]',
    );
    expect(sheets).toHaveLength(1);
    expect(sheets[0].textContent).toContain('#8a3eff');
    expect(sheets[0].nonce).toBe('abc');
    expect(screen.getAllByRole('button')[0]).toHaveClass('local-btn');
    unmount();
    expect(sheets[0].isConnected).toBe(false);
  });
  it('keeps child handlers, supports menus and dismisses on Escape', () => {
    const click = vi.fn(),
      pick = vi.fn();
    render(
      <Dropdown
        trigger="click"
        menu={{ items: [{ key: 'a', label: 'Choice' }], onClick: pick }}
      >
        <button onClick={click}>Open</button>
      </Dropdown>,
    );
    const button = screen.getByText('Open');
    fireEvent.click(button);
    expect(click).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('menuitem'));
    expect(pick).toHaveBeenCalledWith(expect.objectContaining({ key: 'a' }));
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.click(button);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
  });
  it('validates forms and preserves nested values', () => {
    const finish = vi.fn();
    render(
      <Form onFinish={finish}>
        <Form.Item
          name={['person', 'name']}
          label="Person"
          rules={[{ required: true, message: 'Required' }]}
        >
          <Input />
        </Form.Item>
        <Button htmlType="submit">Send</Button>
      </Form>,
    );
    fireEvent.submit(
      screen.getByRole('button', { name: 'Send' }).closest('form')!,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Required');
    expect(finish).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Person'), {
      target: { value: 'Lee' },
    });
    fireEvent.submit(
      screen.getByRole('button', { name: 'Send' }).closest('form')!,
    );
    expect(finish).toHaveBeenCalledWith({ person: { name: 'Lee' } });
  });
  it('supports keyboard selection and modal dismissal', () => {
    const change = vi.fn(),
      cancel = vi.fn();
    render(
      <Modal open onCancel={cancel}>
        <Segmented
          options={['a', { value: 'b', disabled: true }, 'c']}
          onChange={change}
        />
      </Modal>,
    );
    fireEvent.keyDown(screen.getByRole('radio', { name: 'a' }), {
      key: 'ArrowRight',
    });
    expect(screen.getByRole('radio', { name: 'c' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(cancel).toHaveBeenCalledOnce();
  });
  it('allows a failed tree load to be retried', async () => {
    const loadData = vi
      .fn()
      .mockRejectedValueOnce(new Error('retry'))
      .mockResolvedValueOnce([]);
    render(
      <Tree
        treeData={[{ key: 'root', title: 'Root', isLeaf: false }]}
        loadData={loadData}
      />,
    );
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() =>
      expect(screen.getByRole('treeitem')).toHaveAttribute(
        'aria-expanded',
        'false',
      ),
    );
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(screen.getByRole('button')).toBeEnabled());
    expect(loadData).toHaveBeenCalledTimes(2);
  });
});
