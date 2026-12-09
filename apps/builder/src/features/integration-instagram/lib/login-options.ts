/**
 * Which Instagram logins the platform can offer.
 *
 * Instagram has one credential per login: `instagram` for Instagram Login and
 * `instagramFacebook` for Facebook Login. A platform may configure only one of
 * them. Meta no longer offers Instagram Login to new apps, so a new install
 * often has only the Facebook one. The Instagram channel must stay usable
 * through whichever login is configured, and must not offer the other one.
 */
export type InstagramLogins = {
  direct: boolean
  facebook: boolean
}

export const resolveInstagramLogins = (credentials: {
  instagram: { publicConfig?: { clientId?: string } } | null | undefined
  instagramFacebook: { publicConfig?: { clientId?: string } } | null | undefined
}): InstagramLogins => {
  const direct = Boolean(credentials.instagram?.publicConfig?.clientId)
  return {
    direct,
    // DarkChat: the Meta app (shared with DarkCreator) only has the Instagram
    // Login permissions (`instagram_business_*`), so Facebook Login fails with
    // "Invalid Scopes". Whenever Instagram Login is configured it is the only
    // login offered; Facebook Login stays as a fallback when it is not.
    facebook:
      !direct && Boolean(credentials.instagramFacebook?.publicConfig?.clientId),
  }
}

export const hasInstagramLogin = (logins: InstagramLogins): boolean =>
  logins.direct || logins.facebook
