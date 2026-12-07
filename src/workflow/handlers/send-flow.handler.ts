import { Injectable, Logger } from '@nestjs/common';
import type { NodeHandler, WorkflowNode, ExecutionContext, IncomingMessage, NodeResult } from '../node-handler.interface';
import { VariableResolver } from '../variable-resolver.service';

@Injectable()
export class SendFlowHandler implements NodeHandler {
  private readonly logger = new Logger(SendFlowHandler.name);

  constructor(private readonly variables: VariableResolver) {}

  async execute(
    node: WorkflowNode,
    ctx: ExecutionContext,
    _input?: IncomingMessage,
  ): Promise<NodeResult> {
    const config = node.config || {};
    const flowId: string = config.flowId || '';
    const flowName: string = config.flowName || '';
    const flowCta: string = config.flowCta || 'Open';

    if (!flowId) {
      return { status: 'CONTINUE', outputHandle: '__default', output: { skipped: 'no flow selected' } };
    }

    const resolveCtx = this.variables.buildContext(
      ctx.session.variables,
      { phone: ctx.customerPhone },
      {},
      ctx.businessName,
    );

    const body = this.variables.resolveText(config.body || 'Please fill out this form', resolveCtx);
    const footer = config.footer ? this.variables.resolveText(config.footer, resolveCtx) : undefined;

    const result = await ctx.channel.sendFlowMessage(
      ctx.customerPhone,
      flowId,
      flowName,
      body,
      ctx.credentials,
      footer,
      flowCta,
    );

    if (!result.success) {
      return { status: 'ERROR', error: result.error, output: { flowId, flowName } };
    }

    return { status: 'CONTINUE', outputHandle: '__default', output: { flowId, flowName, messageId: result.messageId } };
  }
}
