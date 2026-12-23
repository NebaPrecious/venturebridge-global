import { toMemberView, type MemberRecord } from './auth.mapper';

const record: MemberRecord = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'member@example.com',
  fullName: 'Test Member',
  phone: '+237600000001',
  locale: 'fr',
  emailVerifiedAt: null,
  founderProfile: { id: 'f' },
  investorProfile: null,
};

describe('toMemberView', () => {
  it('returns exactly the member view keys', () => {
    expect(Object.keys(toMemberView(record)).sort()).toEqual(
      ['email', 'emailVerified', 'fullName', 'id', 'locale', 'phone', 'roles'].sort(),
    );
  });

  it('derives roles and email confirmation', () => {
    expect(toMemberView(record)).toMatchObject({ roles: ['founder'], emailVerified: false });
    expect(
      toMemberView({
        ...record,
        founderProfile: { id: 'f' },
        investorProfile: { id: 'i' },
        emailVerifiedAt: new Date(),
      }),
    ).toMatchObject({ roles: ['founder', 'investor'], emailVerified: true });
  });
});
