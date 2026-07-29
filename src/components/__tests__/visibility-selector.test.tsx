import { fireEvent, render } from '@testing-library/react-native';

import { VisibilitySelector } from '@/components/controls';

describe('VisibilitySelector', () => {
  it('makes the shared default and private alternative explicit', async () => {
    const onChange = jest.fn();
    const screen = await render(<VisibilitySelector value="shared" onChange={onChange} />);
    const shared = screen.getByRole('radio', { name: 'Shared' });
    const privateOption = screen.getByRole('radio', { name: 'Private' });

    expect(shared.props.accessibilityState).toMatchObject({ checked: true });
    expect(privateOption.props.accessibilityState).toMatchObject({ checked: false });

    await fireEvent.press(privateOption);
    expect(onChange).toHaveBeenCalledWith('private');
  });

  it('disables private profile facts without hiding the reasoned destination choice', async () => {
    const screen = await render(
      <VisibilitySelector value="shared" onChange={() => undefined} privateDisabled />,
    );
    expect(screen.getByRole('radio', { name: 'Private' }).props.accessibilityState).toMatchObject({
      disabled: true,
    });
  });
});
