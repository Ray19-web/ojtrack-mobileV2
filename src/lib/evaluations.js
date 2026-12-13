import { supabase } from './supabase';

async function rpc(name, args = {}) {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  return data || {};
}

export const fetchEvaluationWorkspace = () => rpc('mobile_evaluation_workspace');
export const submitEvaluation = ({ requestId, scores, comments }) => rpc('mobile_submit_evaluation', {
  p_request_id: Number(requestId), p_scores: scores, p_comments: comments.trim(),
});
export const saveEvaluationForm = ({ versionId = null, title, description, scoreMode }) => rpc('mobile_eval_save_form', { p_version_id: versionId, p_title: title.trim(), p_description: description.trim(), p_score_mode: scoreMode });
export const fetchEvaluationBuilder = (versionId) => rpc('mobile_eval_get_form', { p_version_id: Number(versionId) });
export const addEvalSection = ({ versionId, title }) => rpc('mobile_eval_add_section', { p_version_id: Number(versionId), p_title: title.trim() });
export const deleteEvalSection = ({ versionId, sectionId }) => rpc('mobile_eval_delete_section', { p_version_id: Number(versionId), p_section_id: Number(sectionId) });
export const addEvalCriterion = ({ versionId, sectionId, label, maxScore }) => rpc('mobile_eval_add_criterion', { p_version_id: Number(versionId), p_section_id: Number(sectionId), p_label: label.trim(), p_max_score: Number(maxScore) || 5 });
export const deleteEvalCriterion = ({ versionId, criterionId }) => rpc('mobile_eval_delete_criterion', { p_version_id: Number(versionId), p_criterion_id: Number(criterionId) });
export const addEvalRule = ({ versionId, minScore, maxScore, label, description }) => rpc('mobile_eval_add_rule', { p_version_id: Number(versionId), p_min_score: Number(minScore), p_max_score: Number(maxScore), p_label: label.trim(), p_description: (description || '').trim() });
export const deleteEvalRule = ({ versionId, ruleId }) => rpc('mobile_eval_delete_rule', { p_version_id: Number(versionId), p_rule_id: Number(ruleId) });
export const publishEvalForm = (versionId) => rpc('mobile_eval_publish_form', { p_version_id: Number(versionId) });
export const fetchEvalCompanies = () => rpc('mobile_eval_companies');
export const sendEvalForms = ({ versionIds, companyIds }) => rpc('mobile_eval_send_form', { p_version_ids: versionIds.map(Number), p_company_ids: companyIds.map(Number) });
export const fetchEvalSubmissions = () => rpc('mobile_eval_submissions');
export const fetchEvalSubmissionDetail = (requestId) => rpc('mobile_eval_submission_detail', { p_request_id: Number(requestId) });
