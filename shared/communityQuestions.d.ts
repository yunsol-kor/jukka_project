export type DiscussionPost = {source:string; title:string; url:string; excerpt:string};
export type CommunityQuestion = {text:string; url:string};
export function questionsForPosts(posts: readonly DiscussionPost[] | undefined): CommunityQuestion[];
export function keywordsForPosts(posts: readonly DiscussionPost[] | undefined, excluded?:string[]): {text:string;count:number}[];
